import { beforeAll, describe, expect, it } from "vitest";
import app from "../src/index";
import { makeEnv, type MockEnv } from "./mockdb";

/**
 * T-168d: /v1/garments/:id/mask-edit — the mask-correction flywheel route.
 * Masks only, never photo pixels; idempotent upsert by (user_id, image_id)
 * (a retry is a no-op; a re-edit lands as the row's new latest correction).
 */

const USER_A = "device-mask-a12345678";
const USER_B = "device-mask-b98765432";
const NOW = Date.UTC(2026, 11, 1, 9);
const PROB_B64 = "iVBORw0KGgo="; // PNG signature prefix — the worker stores, never decodes
const MASK_B64 = "iVBORw0KGgoMask=";

let env: MockEnv;
let tokenA: string;
let tokenB: string;

function call(path: string, init?: RequestInit, withAuth = false, tok?: string) {
  const headers: Record<string, string> = {
    "content-type": "application/json",
    ...(init?.headers as Record<string, string>),
  };
  if (withAuth) headers.authorization = `Bearer ${tok ?? ""}`;
  return app.request(path, { ...init, headers }, env as never);
}

function edit(over: Record<string, unknown> = {}) {
  return {
    imageId: "g_test1",
    probB64: PROB_B64,
    maskB64: MASK_B64,
    nStrokes: 3,
    editMs: 8200,
    source: "t168_freehand",
    ts: NOW,
    ...over,
  };
}

async function register(deviceId: string): Promise<string> {
  const r = await call("/v1/auth/device", {
    method: "POST",
    body: JSON.stringify({ deviceId, onboarding: { city: "Berlin" } }),
  });
  expect(r.status).toBe(200);
  return (await r.json()).token as string;
}

beforeAll(async () => {
  env = makeEnv();
  tokenA = await register(USER_A);
  tokenB = await register(USER_B);
});

describe("/v1/garments/:id/mask-edit", () => {
  it("requires auth", async () => {
    const r = await call("/v1/garments/g_test1/mask-edit", {
      method: "POST",
      body: JSON.stringify(edit()),
    });
    expect([401, 403]).toContain(r.status);
  });

  it("rejects a malformed id", async () => {
    const r = await call("/v1/garments/bad id../mask-edit", {
      method: "POST",
      body: JSON.stringify(edit()),
    }, true, tokenA);
    expect(r.status).toBe(400);
  });

  it("rejects an invalid payload (schema)", async () => {
    // wrong source literal
    let r = await call("/v1/garments/g_test1/mask-edit", {
      method: "POST",
      body: JSON.stringify(edit({ source: "other" })),
    }, true, tokenA);
    expect(r.status).toBe(400);
    // negative strokes
    r = await call("/v1/garments/g_test1/mask-edit", {
      method: "POST",
      body: JSON.stringify(edit({ nStrokes: -1 })),
    }, true, tokenA);
    expect(r.status).toBe(400);
    // empty blob
    r = await call("/v1/garments/g_test1/mask-edit", {
      method: "POST",
      body: JSON.stringify(edit({ maskB64: "" })),
    }, true, tokenA);
    expect(r.status).toBe(400);
  });

  it("rejects an imageId that does not match the path", async () => {
    const r = await call("/v1/garments/g_other/mask-edit", {
      method: "POST",
      body: JSON.stringify(edit()),
    }, true, tokenA);
    expect(r.status).toBe(400);
    expect((await r.json()).error).toMatch(/match/);
  });

  it("rejects an oversized declared body before parse", async () => {
    const r = await call("/v1/garments/g_test1/mask-edit", {
      method: "POST",
      headers: { "content-length": String(2 * 1024 * 1024) },
      body: JSON.stringify(edit()),
    }, true, tokenA);
    expect(r.status).toBe(413);
  });

  it("accepts a valid pair and stores it (masks only)", async () => {
    const r = await call("/v1/garments/g_test1/mask-edit", {
      method: "POST",
      body: JSON.stringify(edit()),
    }, true, tokenA);
    expect(r.status).toBe(200);
    expect((await r.json()).ok).toBe(true);

    const rows = await mockSelect();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      image_id: "g_test1",
      source: "t168_freehand",
      prob_b64: PROB_B64,
      mask_b64: MASK_B64,
      n_strokes: 3,
      edit_ms: 8200,
      ts: NOW,
    });
  });

  it("is idempotent: a retried pair is a no-op", async () => {
    const r = await call("/v1/garments/g_test1/mask-edit", {
      method: "POST",
      body: JSON.stringify(edit()),
    }, true, tokenA);
    expect(r.status).toBe(200);
    const rows = await mockSelect();
    expect(rows).toHaveLength(1);
    expect(rows[0]?.updated_at).toBeTypeOf("number");
  });

  it("a re-edit lands as the row's new latest correction", async () => {
    const r = await call("/v1/garments/g_test1/mask-edit", {
      method: "POST",
      body: JSON.stringify(edit({ maskB64: "iVBORw0KGgoV2=", nStrokes: 7, editMs: 4100 })),
    }, true, tokenA);
    expect(r.status).toBe(200);
    const rows = await mockSelect();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ mask_b64: "iVBORw0KGgoV2=", n_strokes: 7, edit_ms: 4100 });
  });

  it("is tenant-scoped: user B's edit on the same id never touches A's row", async () => {
    const r = await call("/v1/garments/g_test1/mask-edit", {
      method: "POST",
      body: JSON.stringify(edit({ maskB64: "iVBORw0KGgoB=" })),
    }, true, tokenB);
    expect(r.status).toBe(200);

    const rowsA = await mockSelect(USER_A);
    expect(rowsA).toHaveLength(1);
    expect(rowsA[0]).toMatchObject({ mask_b64: "iVBORw0KGgoV2=", n_strokes: 7 });
    const rowsB = await mockSelect(USER_B);
    expect(rowsB).toHaveLength(1);
    expect(rowsB[0]).toMatchObject({ mask_b64: "iVBORw0KGgoB=" });
  });
});

/** Test-only read: the mock pattern-routes `SELECT * FROM mask_edits`. */
async function mockSelect(userId: string = USER_A): Promise<Record<string, unknown>[]> {
  const stmt = env.DB.prepare("SELECT * FROM mask_edits WHERE user_id = ?");
  return (await stmt.bind(userId).all()).results;
}
