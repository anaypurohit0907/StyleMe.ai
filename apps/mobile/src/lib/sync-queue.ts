/**
 * Opportunistic sync queue — the learning loop's outbox.
 *
 * The app is offline-first: recommendations and preference learning run on
 * the local engine. This queue persists the worker-bound half (wardrobe
 * snapshots, learn events, laundry events) as meta rows and drains it
 * best-effort whenever something is enqueued or Today reloads.
 *
 * Deletions (T-125): upserts NEVER prune — the worker's wardrobe only grows
 * through snapshots. `enqueueDeletion` is the single shrink path: ids live in
 * a dedicated meta row until a delivered snapshot acks them, so a local
 * delete reaches D1 even if the very next snapshot is hours away.
 *
 * Overflow policy: the queue holds at most MAX_JOBS entries; on a long
 * offline streak the OLDEST jobs are dropped first (bounded storage beats
 * unbounded growth — signals are delayed, and after a long silence the
 * freshest wardrobe snapshot and the most recent picks are the ones worth
 * keeping). Everything else survives until the worker accepts it.
 *
 * Concurrency: enqueue mutations are serialized through a promise chain,
 * and every job carries a stable id — the drain removes exactly the ids it
 * delivered, re-reading the row after the network awaits so a job enqueued
 * mid-drain is never clobbered (no lost-update window).
 */
import type { Garment, LaundryEvent, LearnEvent, WardrobeSync } from "@styleme/schema";
import { metaGet, metaSet } from "./db";
import { getDeviceId } from "./local";
import { sendLaundry, sendLearn, syncWardrobe } from "./api";

const QUEUE_KEY = "syncQueue";
/** Durable deletions: garment ids removed locally, not yet acked by the worker.
 * Upserts never prune — this store is the ONLY shrink path for the D1 wardrobe. */
const DELETIONS_KEY = "syncDeletedIds";
const MAX_JOBS = 200;
/** Wardrobe snapshots are capped by the worker contract; keep the newest. */
const SYNC_CAP = 500;

export type SyncJob = {
  id: string;
} & (
  | { kind: "wardrobe"; sync: WardrobeSync }
  | { kind: "learn"; ev: LearnEvent }
  | { kind: "laundry"; ev: LaundryEvent }
);

/** Distributive Omit — keeps each job variant's own payload type. */
type NewSyncJob = SyncJob extends infer J ? (J extends { id: string } ? Omit<J, "id"> : never) : never;

function newJobId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

async function readQueue(): Promise<SyncJob[]> {
  const raw = await metaGet(QUEUE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as SyncJob[];
    return Array.isArray(parsed) ? parsed.filter((j) => j && typeof j.id === "string") : [];
  } catch {
    return [];
  }
}

async function readDeletions(): Promise<string[]> {
  const raw = await metaGet(DELETIONS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string" && x.length > 0) : [];
  } catch {
    return [];
  }
}

async function writeDeletions(ids: string[]): Promise<void> {
  // Contract cap 500; on an absurd offline backlog keep the newest intent.
  await metaSet(DELETIONS_KEY, JSON.stringify(ids.slice(-SYNC_CAP)));
}

async function writeQueue(jobs: SyncJob[]): Promise<void> {
  // listGarments is newest-first; so is the drop policy here (oldest first).
  await metaSet(QUEUE_KEY, JSON.stringify(jobs.slice(0, MAX_JOBS)));
}

/** Serialize queue mutations so concurrent enqueues never lose each other. */
let mutationChain: Promise<void> = Promise.resolve();
function serialized<T>(op: () => Promise<T>): Promise<T> {
  const run = mutationChain.then(op, op);
  mutationChain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

/** Push a job and kick a background drain. Wardrobe snapshots replace any
 * pending one — the worker only ever needs the latest. */
export function enqueue(job: NewSyncJob): Promise<void> {
  return serialized(async () => {
    const id = newJobId();
    // Learn jobs carry their queue id so the worker can dedupe retries
    // (at-least-once delivery applies exactly once — T-041).
    const withId = (
      job.kind === "learn" ? { ...job, id, ev: { ...job.ev, jobId: id } } : { ...job, id }
    ) as SyncJob;
    try {
      let jobs = await readQueue();
      if (job.kind === "wardrobe") {
        jobs = jobs.filter((j) => j.kind !== "wardrobe");
        // T-125: every snapshot carries the undelivered deletions — the
        // durable store is truth, so the field below stays [] and gets
        // filled from the store here, inside the serialized mutation.
        if (withId.kind === "wardrobe") withId.sync.deletions = (await readDeletions()).slice(-SYNC_CAP);
      }
      jobs.unshift(withId); // newest first; writeQueue trims the oldest tail
      await writeQueue(jobs);
    } catch {
      // Queue storage itself failed — logging must never break the flow.
      return;
    }
    void drain();
  });
}

/** Queue the current wardrobe as a sync snapshot (upserts only; deletions
 * ride the durable deletion store — enqueue fills them). Newest first. */
export function enqueueWardrobe(garments: Garment[], ts: number): Promise<void> {
  return enqueue({
    kind: "wardrobe",
    sync: { upserts: garments.slice(0, SYNC_CAP), deletions: [], ts },
  });
}

/**
 * Record a garment deletion durably and make sure it is en route to the
 * worker (T-125). Safe to call after the local row is gone: the id lives in
 * its own meta row until a delivered wardrobe snapshot acks it, surviving
 * app kills exactly like upserts do. Storage failures never throw — the
 * local delete stays the user-facing truth either way.
 */
export function enqueueDeletion(garmentId: string): Promise<void> {
  return serialized(async () => {
    try {
      const ids = await readDeletions();
      if (!ids.includes(garmentId)) {
        await writeDeletions([...ids, garmentId]);
      }
      const jobs = await readQueue();
      const pending = jobs.find((j) => j.kind === "wardrobe");
      if (pending && pending.kind === "wardrobe") {
        // Ride the pending snapshot: merge the store into its deletions.
        const merged = [...new Set([...pending.sync.deletions, ...(await readDeletions())])].slice(-SYNC_CAP);
        if (merged.length !== pending.sync.deletions.length) {
          pending.sync.deletions = merged;
          await writeQueue(jobs);
        }
      } else {
        // No snapshot pending — a deletion-only job still shrinks the D1
        // wardrobe (upserts: []). Inline enqueue body: calling enqueue()
        // here would deadlock on the shared mutation chain.
        const withId = {
          kind: "wardrobe",
          sync: { upserts: [] as Garment[], deletions: (await readDeletions()).slice(-SYNC_CAP), ts: Date.now() },
          id: newJobId(),
        } as SyncJob;
        jobs.unshift(withId);
        await writeQueue(jobs);
      }
    } catch {
      // Queue/storage failure — never break the local delete.
      return;
    }
    void drain();
  });
}

export function enqueueLearn(ev: LearnEvent): Promise<void> {
  return enqueue({ kind: "learn", ev });
}

export function enqueueLaundry(ev: LaundryEvent): Promise<void> {
  return enqueue({ kind: "laundry", ev });
}

let draining = false;

/** Narration hook (T-076): surfaces subscribe to drain lifecycle so the
 * Wardrobe header can show one honest line while the queue moves. */
export type SyncEvent = "draining" | "saved" | "idle";

const listeners = new Set<(e: SyncEvent) => void>();

/** Subscribe to queue activity. Returns an unsubscribe function. */
export function onSyncEvent(cb: (e: SyncEvent) => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function emitSync(e: SyncEvent): void {
  for (const cb of listeners) cb(e);
}

/** Pending job count — cheap, reads the same meta row the drain does. */
export async function queueLength(): Promise<number> {
  return (await readQueue()).length;
}

/** Best-effort flush of everything pending. Never throws; the drain holds no
 * lock across network awaits — delivered ids are removed from a fresh read. */
export async function drain(): Promise<void> {
  if (draining) return;
  draining = true;
  let delivered: string[] = [];
  try {
    const snapshot = await readQueue();
    if (snapshot.length === 0) return;
    // T-076 review: only announce a drain that has something to send —
    // an empty drain must not flash the "Saving…" line.
    emitSync("draining");
    const deviceId = await getDeviceId();
    const deliveredDeletions = new Set<string>();
    for (const job of snapshot) {
      try {
        if (job.kind === "learn") await sendLearn(deviceId, job.ev);
        else if (job.kind === "wardrobe") {
          await syncWardrobe(deviceId, job.sync);
          // Ack: these deletions reached the worker — clear them from the
          // durable store in the same serialized mutation that drops the job.
          for (const id of job.sync.deletions) deliveredDeletions.add(id);
        } else await sendLaundry(deviceId, job.ev);
        delivered.push(job.id);
      } catch {
        // Offline or auth-pending — the job stays for the next drain.
      }
    }
    if (delivered.length > 0) {
      await serialized(async () => {
        const current = await readQueue();
        const done = new Set(delivered);
        await writeQueue(current.filter((j) => !done.has(j.id)));
        if (deliveredDeletions.size > 0) {
          const rest = (await readDeletions()).filter((x) => !deliveredDeletions.has(x));
          await writeDeletions(rest);
        }
      });
    }
  } catch {
    // Storage/network trouble — the queue survives for the next attempt.
  } finally {
    draining = false;
    emitSync(delivered.length > 0 ? "saved" : "idle");
  }
}
