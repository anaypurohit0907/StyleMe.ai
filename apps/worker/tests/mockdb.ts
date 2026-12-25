/**
 * Minimal in-memory D1 mock — pattern-routes the queries the worker uses.
 * Good enough for API-surface integration tests without a network.
 */

type Row = Record<string, unknown>;

/** Composite garments key — mirrors the real D1 PK (user_id, id). */
function gkey(userId: string, id: string): string {
  return JSON.stringify([userId, id]);
}
export { gkey };

class Stmt {
  constructor(private db: MockD1, private sql: string, private params: unknown[]) {}

  private key() {
    return this.sql.replace(/\s+/g, " ").trim();
  }

  private users(): Row[] {
    return [...this.db.users.values()];
  }

  async first(): Promise<Row | null> {
    return this.all().then((r) => r.results[0] ?? null);
  }

  async all(): Promise<{ results: Row[] }> {
    const sql = this.key();
    const [p0] = this.params;
    if (sql.startsWith("INSERT INTO rate_limit") && sql.includes("RETURNING n")) {
      // Faithful model of the fixed-window upsert (T-075): insert or reset
      // when the stored window is older, increment otherwise.
      const key = p0 as string;
      const windowStart = this.params[1] as number;
      const olderThan = this.params[2] as number;
      const current = this.db.rateLimit.get(key);
      let n: number;
      if (!current) {
        this.db.rateLimit.set(key, { window_start: windowStart, n: 1 });
        n = 1;
      } else if (current.window_start < olderThan) {
        current.window_start = windowStart;
        current.n = 1;
        n = 1;
      } else {
        current.n += 1;
        n = current.n;
      }
      return { results: [{ n }] };
    }
    if (sql.startsWith("SELECT prefs_reset_at AS r FROM users WHERE id = ?")) {
      const row = this.db.users.get(p0 as string) ?? null;
      return { results: row ? [{ r: row.prefs_reset_at ?? 0 }] : [] };
    }
    if (sql.startsWith("SELECT * FROM users")) {
      // Test hook: model a stale-read race window — one missed read.
      if (this.db.suppressUserGetOnce === p0) {
        this.db.suppressUserGetOnce = null;
        return { results: [] };
      }
      const row = this.db.users.get(p0 as string) ?? null;
      return { results: row ? [row] : [] };
    }
    if (sql.startsWith("SELECT * FROM garments")) {
      return {
        results: [...this.db.garments.values()].filter((g) => g.user_id === p0),
      };
    }
    if (sql.startsWith("SELECT copy FROM tone_cache")) {
      const entry = this.db.toneCache.get(`${p0}:${this.params[1]}`) ?? null;
      return { results: entry ? [{ copy: entry.copy }] : [] };
    }
    if (sql.startsWith("SELECT * FROM mask_edits")) {
      return {
        results: [...this.db.maskEdits.values()].filter((r) => r.user_id === p0),
      };
    }
    return { results: [] };
  }

  /**
   * Returns D1's `{ meta: { changes } }` shape. `changes` is exact for the
   * learn_events dedupe statements (the only place the worker reads it);
   * other writes report 1 when a row was touched.
   */
  async run(): Promise<{ meta: { changes: number } }> {
    const sql = this.key();
    const p = this.params;
    let changes = 0;
    if (sql.startsWith("INSERT OR IGNORE INTO learn_events")) {
      const key = gkey(p[0] as string, p[1] as string);
      if (!this.db.learnEvents.has(key)) {
        this.db.learnEvents.set(key, { created_at: p[2] as number });
        changes = 1;
      }
    } else if (sql.startsWith("DELETE FROM learn_events WHERE user_id = ? AND created_at < ?")) {
      const cutoff = p[1] as number;
      for (const [key, e] of this.db.learnEvents) {
        if (key.startsWith(`${p[0] as string} `) && e.created_at < cutoff) {
          this.db.learnEvents.delete(key);
          changes++;
        }
      }
    } else if (sql.startsWith("DELETE FROM learn_events WHERE user_id = ? AND id = ?")) {
      if (this.db.learnEvents.delete(gkey(p[0] as string, p[1] as string))) changes = 1;
    } else if (sql === "DELETE FROM learn_events WHERE user_id = ?") {
      // T-130 reset: drop the tenant's dedupe markers (the prefs_reset_at
      // watermark, not these rows, is the replay guard).
      for (const key of [...this.db.learnEvents.keys()]) {
        if (key.startsWith(`${p[0] as string} `)) {
          this.db.learnEvents.delete(key);
          changes++;
        }
      }
    } else if (sql.startsWith("INSERT INTO users")) {
      const id = p[0] as string;
      const existing = this.db.users.get(id);
      if (existing) {
        // Faithful to SQLite: ON CONFLICT DO NOTHING is a no-op; a plain
        // duplicate INSERT is a constraint violation (never a false-green).
        if (!sql.includes("ON CONFLICT")) {
          throw new Error(`UNIQUE constraint failed: users.id (${id})`);
        }
      } else {
        this.db.users.set(id, {
          id,
          locale: p[1],
          onboarding: p[2],
          tone: p[3],
          prefs_reset_at: 0,
          prefs: p[4],
          explore_state: p[5],
          created_at: p[6],
          reg_secret_hash: p[7] ?? null,
        });
      }
    } else if (sql.startsWith("UPDATE users SET reg_secret_hash")) {
      // Conditional on NULL, like the real SQL (first-writer-wins).
      const u = this.db.users.get(p[1] as string);
      if (u && u.reg_secret_hash == null) u.reg_secret_hash = p[0];
    } else if (sql.startsWith("UPDATE users SET onboarding")) {
      const u = this.db.users.get(p[2] as string);
      if (u) {
        if (p[0]) u.onboarding = p[0];
        if (p[1]) u.tone = p[1];
      }
    } else if (sql.startsWith("UPDATE users SET prefs")) {
      if (this.db.failNextUsersPrefsUpdate) {
        this.db.failNextUsersPrefsUpdate = false;
        throw new Error("injected users update failure (test hook)");
      }
      const u = this.db.users.get(p[2] as string);
      if (u) {
        if (sql.includes("prefs_reset_at")) {
          // T-130 reset: prefs = ?, explore_state = NULL, prefs_reset_at = ?
          u.prefs = p[0];
          u.explore_state = null;
          u.prefs_reset_at = p[1];
        } else {
          u.prefs = p[0];
          u.explore_state = p[1];
        }
      }
    } else if (sql.startsWith("INSERT INTO garments")) {
      // INSERT ... ON CONFLICT(user_id, id) DO UPDATE — mirrors src/db.ts:
      // SET attrs, status, photo_ref, embedding, last_worn_at, corrections.
      const userId = p[1] as string;
      const id = p[0] as string;
      const key = gkey(userId, id);
      const existing = this.db.garments.get(key);
      if (existing) {
        if (!sql.includes("ON CONFLICT")) {
          throw new Error(`UNIQUE constraint failed: garments(user_id, id) for ${id}`);
        }
        existing.attrs = p[2];
        existing.status = p[3];
        existing.photo_ref = p[4];
        existing.embedding = p[5];
        existing.last_worn_at = p[7];
        existing.corrections = p[8];
      } else {
        this.db.garments.set(key, {
          id,
          user_id: userId,
          attrs: p[2],
          status: p[3],
          photo_ref: p[4],
          embedding: p[5],
          added_at: p[6],
          last_worn_at: p[7],
          corrections: p[8],
        });
      }
    } else if (sql.startsWith("DELETE FROM garments")) {
      // DELETE FROM garments WHERE id = ? AND user_id = ?
      this.db.garments.delete(gkey(p[1] as string, p[0] as string));
    } else if (sql.startsWith("UPDATE garments SET status")) {
      // T-201: binds (status, id, userId) — status only. The MVP mock also
      // NULLed last_worn_at on "washed", encoding the fossil it should
      // have caught; recency survives the wash now (mirror of the fix).
      const g = this.db.garments.get(gkey(p[2] as string, p[1] as string));
      if (g && g.user_id === p[2]) {
        g.status = p[0];
      }
    } else if (sql.startsWith("UPDATE garments SET last_worn_at")) {
      const g = this.db.garments.get(gkey(p[2] as string, p[1] as string));
      if (g && g.user_id === p[2]) g.last_worn_at = p[0];
    } else if (sql.startsWith("INSERT INTO suggestions")) {
      this.db.suggestions.push({
        user_id: p[0],
        offered: p[1],
        picked: p[2],
        context: p[3],
        ts: p[4],
      });
    } else if (sql.startsWith("UPDATE suggestions SET picked")) {
      const last = [...this.db.suggestions].reverse().find((s) => s.user_id === p[1]);
      if (last) last.picked = p[0];
    } else if (sql.startsWith("INSERT INTO wear_log")) {
      this.db.wearLog.push({ user_id: p[0], garment_ids: p[1], worn_at: p[2] });
    } else if (sql.startsWith("INSERT INTO laundry_events")) {
      this.db.laundry.push({ user_id: p[0], garment_ids: p[1], event: p[2] });
    } else if (sql.startsWith("INSERT INTO tone_cache")) {
      this.db.toneCache.set(`${p[0]}:${p[1]}`, { copy: p[2] });
      changes = 1;
    } else if (sql.startsWith("INSERT INTO mask_edits")) {
      // T-168d: INSERT ... ON CONFLICT(user_id, image_id) DO UPDATE —
      // mirrors the worker route (idempotent upsert; a re-edit lands as
      // the row's new latest correction).
      const userId = p[0] as string;
      const imageId = p[1] as string;
      const key = gkey(userId, imageId);
      const row = {
        source: p[2],
        prob_b64: p[3],
        mask_b64: p[4],
        n_strokes: p[5],
        edit_ms: p[6],
        ts: p[7],
        updated_at: p[8],
      };
      const existing = this.db.maskEdits.get(key);
      if (existing) {
        if (!sql.includes("ON CONFLICT")) {
          throw new Error(`UNIQUE constraint failed: mask_edits (user_id, image_id)`);
        }
        Object.assign(existing, row);
      } else {
        this.db.maskEdits.set(key, { user_id: userId, image_id: imageId, ...row });
      }
      changes = 1;
    }
    return { meta: { changes } };
  }
}

export class MockD1 {
  users = new Map<string, Row>();
  /** Keyed by composite (user_id, id) — tenant-scoped like real D1. */
  garments = new Map<string, Row>();
  suggestions: Row[] = [];
  wearLog: Row[] = [];
  laundry: Row[] = [];
  toneCache = new Map<string, { copy: string }>();
  /** learn_events dedupe table — mirrors migrations/0004 (keyed user+id). */
  learnEvents = new Map<string, { created_at: number }>();
  /** mask_edits flywheel table — mirrors migrations/0007 (keyed user+image). */
  maskEdits = new Map<string, Row>();
  /** Test hook: throw once inside DB.batch's users-prefs UPDATE (T-041). */
  failNextUsersPrefsUpdate = false;
  /** Test hook: next `SELECT * FROM users` for this id misses once (race window). */
  suppressUserGetOnce: string | null = null;
  /** D1-backed auth rate-limit counters (T-075). */
  rateLimit = new Map<string, { window_start: number; n: number }>();

  /** Row lookup with the same tenant scoping the real schema enforces. */
  garment(userId: string, id: string): Row | undefined {
    return this.garments.get(gkey(userId, id));
  }

  prepare(sql: string) {
    return {
      bind: (...params: unknown[]) => new Stmt(this, sql, params),
    };
  }

  async batch(stmts: { run: () => Promise<unknown> }[]): Promise<unknown[]> {
    for (const s of stmts) await s.run();
    return [];
  }
}

export interface MockEnv {
  DB: MockD1;
  PHOTOS: { put: (key: string, val: string | Uint8Array, meta?: unknown) => Promise<void> };
  JWT_SECRET: string;
}

export function makeEnv(): MockEnv {
  return {
    DB: new MockD1(),
    PHOTOS: {
      put: async () => {},
    },
    JWT_SECRET: "test-secret-0123456789-0123456789",
  };
}
