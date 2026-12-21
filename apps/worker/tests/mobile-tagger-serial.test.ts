import { afterEach, describe, expect, it } from "vitest";
import type { GarmentAttrs } from "@styleme/schema";
import {
  getVisionTagger,
  mockTagger,
  setVisionTagger,
  type VisionTagger,
} from "../../mobile/src/lib/vision";

/**
 * T-189: the shared vision tagger must serialize concurrent calls so the
 * app-start retag backfill (T-175), DNA re-scan, and capture never
 * interleave inference or overwrite each other's `lastEmbedding`.
 */

const attrs = (slot: GarmentAttrs["slot"] = "top"): GarmentAttrs => ({
  slot,
  colors: ["black"],
  pattern: "solid",
  fit: "regular",
  formality: 2,
  season: "all",
  material: "medium",
});

const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function makeSlowTagger() {
  let active = 0;
  let maxActive = 0;
  const inner: VisionTagger & { lastEmbedding?: string } = {
    name: "slow-test",
    async tag(uri: string): Promise<GarmentAttrs> {
      active++;
      maxActive = Math.max(maxActive, active);
      try {
        await delay(8);
        if (uri === "bad") throw new Error("boom");
        inner.lastEmbedding = `${uri}-emb`;
        await delay(8);
        return attrs(uri === "shorts" ? "bottom" : "top");
      } finally {
        active--;
      }
    },
    async tagWithConfidence(uri: string) {
      const a = await inner.tag(uri);
      return { attrs: a, slotConfidence: 0.9 };
    },
    lastEmbedding: undefined,
  };
  return { inner, maxActive: () => maxActive };
}

afterEach(() => {
  setVisionTagger(mockTagger);
});

describe("T-189 serialized vision tagger", () => {
  it("runs concurrent tag/tagWithConfidence calls strictly one at a time", async () => {
    const { inner, maxActive } = makeSlowTagger();
    setVisionTagger(inner);
    const t = getVisionTagger();
    const [a, b, c] = await Promise.all([
      t.tagWithConfidence!("a"),
      t.tag("b"),
      t.tagWithConfidence!("shorts"),
    ]);
    expect(maxActive()).toBe(1);
    expect(a.slotConfidence).toBe(0.9);
    expect(a.attrs.slot).toBe("top");
    expect(b.slot).toBe("top");
    expect(c.attrs.slot).toBe("bottom");
  });

  it("each caller's immediate lastEmbedding snapshot is its own embedding", async () => {
    const { inner } = makeSlowTagger();
    setVisionTagger(inner);
    const t = getVisionTagger();
    let snapA: string | undefined;
    let snapB: string | undefined;
    let snapC: string | undefined;
    const runA = (async () => {
      await t.tagWithConfidence!("a");
      snapA = (t as { lastEmbedding?: string }).lastEmbedding;
    })();
    const runB = (async () => {
      await t.tag("b");
      snapB = (t as { lastEmbedding?: string }).lastEmbedding;
    })();
    const runC = (async () => {
      await t.tag("c");
      snapC = (t as { lastEmbedding?: string }).lastEmbedding;
    })();
    await Promise.all([runA, runB, runC]);
    expect(snapA).toBe("a-emb");
    expect(snapB).toBe("b-emb");
    expect(snapC).toBe("c-emb");
  });

  it("a failed tag rejects only its own call and the queue keeps draining", async () => {
    const { inner, maxActive } = makeSlowTagger();
    setVisionTagger(inner);
    const t = getVisionTagger();
    const bad = t.tag("bad");
    const good = t.tag("ok");
    await expect(bad).rejects.toThrow("boom");
    await expect(good).resolves.toMatchObject({ slot: "top" });
    expect(maxActive()).toBe(1);
    expect((t as { lastEmbedding?: string }).lastEmbedding).toBe("ok-emb");
  });

  it("does not expose tagWithConfidence when the inner tagger lacks it", () => {
    const inner: VisionTagger = {
      name: "tag-only",
      async tag() {
        return attrs();
      },
    };
    setVisionTagger(inner);
    expect(getVisionTagger().tagWithConfidence).toBeUndefined();
  });
});
