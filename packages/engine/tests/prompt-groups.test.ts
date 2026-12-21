import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * T-171 guard: the zero-shot prompt groups are keyed plural in the shipped
 * taxonomy (`patterns:*`, `fits:*`), so every caller must ask for those exact
 * keys. A singular lookup ("pattern"/"fit") silently returned None and the
 * callers fell back to "solid"/"regular" for 100% of crops — dead constants
 * in both the mobile app and the flywheel labeler.
 */

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const read = (rel: string) => readFileSync(resolve(ROOT, rel), "utf8");

describe("T-171 zero-shot prompt group keys", () => {
  const taxonomy = JSON.parse(read("apps/mobile/assets/vision/taxonomy.json")) as {
    prompts: string[];
  };
  const embeddings = JSON.parse(read("apps/mobile/assets/vision/prompt_embeddings.json")) as {
    dim: number;
    vectors: number[][];
  };
  const groups: Record<string, string[]> = {};
  for (const p of taxonomy.prompts) {
    const [g, v] = p.split(":");
    if (!g || !v) continue;
    (groups[g] ??= []).push(v);
  }

  it("ships every group the callers request, with the plural pattern/fit keys", () => {
    for (const g of ["slot", "formality", "patterns", "fits", "seasons", "materials"]) {
      expect(groups[g], `missing prompt group ${g}`).toBeDefined();
      expect(groups[g]!.length).toBeGreaterThan(0);
    }
    expect(groups.pattern).toBeUndefined();
    expect(groups.fit).toBeUndefined();
  });

  it("prompt vectors match the prompt list 1:1", () => {
    expect(embeddings.vectors.length).toBe(taxonomy.prompts.length);
    expect(embeddings.dim).toBe(512);
    expect(embeddings.vectors.every((v) => v.length === 512)).toBe(true);
  });

  it("pattern/fit prompt labels cover the legacy schema vocabularies", () => {
    expect(groups.patterns).toEqual(
      expect.arrayContaining(["solid", "striped", "check", "floral", "graphic", "animal", "other"]),
    );
    expect(groups.fits).toEqual(expect.arrayContaining(["slim", "regular", "relaxed", "oversized"]));
  });

  it("mobile + flywheel callers use the plural keys (no singular fallback regression)", () => {
    const mobile = read("apps/mobile/src/lib/onnx-tagger.ts");
    expect(mobile).toContain('zeroShot(e, "patterns")');
    expect(mobile).toContain('zeroShot(e, "fits")');
    expect(mobile).not.toMatch(/zeroShot\(e,\s*"pattern"\)/);
    expect(mobile).not.toMatch(/zeroShot\(e,\s*"fit"\)/);

    const serve = read("ml/serve_tagger.py");
    expect(serve).toContain('zero_shot(e, "patterns")');
    expect(serve).toContain('zero_shot(e, "fits")');
    expect(serve).not.toMatch(/zero_shot\(e,\s*"pattern"\)/);
    expect(serve).not.toMatch(/zero_shot\(e,\s*"fit"\)/);

    const flywheel = read("ml/experiments/segment_flywheel.py");
    expect(flywheel).toContain('zero_shot(e, "patterns")');
    expect(flywheel).toContain('zero_shot(e, "fits")');
    expect(flywheel).not.toMatch(/zero_shot\(e,\s*"pattern"\)/);
    expect(flywheel).not.toMatch(/zero_shot\(e,\s*"fit"\)/);
  });
});
