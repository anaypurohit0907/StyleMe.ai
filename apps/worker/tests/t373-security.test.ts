import { beforeAll, describe, expect, it, vi } from "vitest";
import app from "../src/index";
import { makeEnv, type MockEnv } from "./mockdb";

/**
 * T-373 — worker/API security + privacy review regression tests:
 * request body caps (content-length + chunked via Hono bodyLimit), photos
 * route hardening (503 before parse when R2 disabled, strict raster data
 * URI, decoded bytes to R2), and sanitized client geolocation inputs.
 */

function garment(id: string, slot: string, over: Record<string, unknown> = {}) {
  return {
    id,
    attrs: {
      slot,
      colors: ["blue"],
      pattern: "solid",
      fit: "regular",
      formality: 3,
      season: "all",
      material: "medium",
      ...over,
    },
    status: "available",
    photoRef: `local://${id}`,
    addedAt: Date.UTC(2026, 10, 1),
    lastWornAt: null,
    corrections: [],
  };
}

let env: MockEnv;
let token: string;

async function req(path: string, init?: RequestInit, withAuth = false, e: MockEnv = env) {
  const headers: Record<string, string> = {
    "content-type": "application/json",
    ...(init?.headers as Record<string, string>),
  };
  if (withAuth) headers.authorization = `Bearer ${token}`;
  return app.request(path, { ...init, headers }, e as never);
}

beforeAll(async () => {
  env = makeEnv();
  const r = await app.request(
    "/v1/auth/device",
    {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": "203.0.113.5" },
      body: JSON.stringify({ deviceId: "device-t373-00000001" }),
    },
    env as never,
  );
  token = ((await r.json()) as { token: string }).token;
});

describe("T-373 worker security hardening", () => {
  it("body caps: oversized declared payloads rejected 413 before parsing", async () => {
    const cases: Array<[string, number, boolean]> = [
      ["/v1/auth/device", 40_000, false],
      ["/v1/recommend", 20_000, true],
      ["/v1/learn", 200_000, true],
      ["/v1/laundry", 40_000, true],
      ["/v1/wardrobe/sync", 5 * 1024 * 1024, true],
      ["/v1/prefs/reset", 9_000, true],
    ];
    for (const [path, len, auth] of cases) {
      const r = await req(
        path,
        { method: "POST", headers: { "content-length": String(len) }, body: "x" },
        auth,
      );
      expect(r.status, path).toBe(413);
      const body = (await r.json()) as { error?: string };
      expect(body.error).toBe("payload too large");
    }
  });

  it("photos: R2 disabled returns 503 before parsing the body", async () => {
    const noR2 = makeEnv();
    (noR2 as { PHOTOS?: unknown }).PHOTOS = undefined;
    const r = await req("/v1/photos/p1", { method: "POST", body: "not-json" }, true, noR2);
    expect(r.status).toBe(503);
  });

  it("photos: strict raster data URI — rejects SVG/malformed base64; stores decoded bytes", async () => {
    const puts: Array<{ key: string; val: string | Uint8Array; meta?: unknown }> = [];
    const captureEnv = makeEnv();
    captureEnv.PHOTOS = {
      put: async (key, val, meta) => {
        puts.push({ key, val, meta });
      },
    };

    const svg = await req(
      "/v1/photos/p1",
      { method: "POST", body: JSON.stringify({ data: "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=" }) },
      true,
      captureEnv,
    );
    expect(svg.status).toBe(400);

    const badB64 = await req(
      "/v1/photos/p1",
      { method: "POST", body: JSON.stringify({ data: "data:image/jpeg;base64,!!!!" }) },
      true,
      captureEnv,
    );
    expect(badB64.status).toBe(400);

    const jpeg = await req(
      "/v1/photos/p1",
      { method: "POST", body: JSON.stringify({ data: "data:image/jpeg;base64,aGVsbG8=" }) },
      true,
      captureEnv,
    );
    expect(jpeg.status).toBe(200);
    expect(puts.length).toBe(1);
    expect(puts[0]!.key).toBe("device-t373-00000001/p1.jpg");
    expect(puts[0]!.val).toBeInstanceOf(Uint8Array);
    expect(new TextDecoder().decode(puts[0]!.val as Uint8Array)).toBe("hello");
    expect((puts[0]!.meta as { httpMetadata?: { contentType?: string } }).httpMetadata?.contentType).toBe(
      "image/jpeg",
    );

    const png = await req(
      "/v1/photos/p2",
      { method: "POST", body: JSON.stringify({ data: "data:image/png;base64,aGVsbG8=" }) },
      true,
      captureEnv,
    );
    expect(png.status).toBe(200);
    expect(puts[1]!.key).toBe("device-t373-00000001/p2.png");
    expect((puts[1]!.meta as { httpMetadata?: { contentType?: string } }).httpMetadata?.contentType).toBe(
      "image/png",
    );
  });

  it("recommend: invalid lat/lon are dropped and city is bounded before weather fetch", async () => {
    // Sync a minimal wardrobe so recommend reaches the weather branch.
    const sync = await req(
      "/v1/wardrobe/sync",
      {
        method: "POST",
        body: JSON.stringify({
          upserts: [
            garment("t1", "top", { colors: ["white"], fit: "slim", formality: 3 }),
            garment("b1", "bottom", { colors: ["blue"], formality: 3 }),
            garment("s1", "shoes", { colors: ["black"], formality: 3 }),
          ],
          deletions: [],
          ts: Date.UTC(2026, 11, 26),
        }),
      },
      true,
    );
    expect(sync.status).toBe(200);

    const urls: string[] = [];
    vi.stubGlobal("fetch", async (input: string | URL) => {
      const url = String(input);
      urls.push(url);
      if (url.includes("geocoding-api")) {
        return new Response(JSON.stringify({ results: [{ latitude: 52.52, longitude: 13.41 }] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ current: { temperature_2m: 18.04, precipitation: 0 } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });
    try {
      const r = await req(
        "/v1/recommend",
        {
          method: "POST",
          body: JSON.stringify({
            occasion: "casual",
            mood: "none",
            city: "  Berlin  ",
            lat: 999,
            lon: "not-a-number",
          }),
        },
        true,
      );
      expect(r.status).toBe(200);
      expect(urls.some((u) => u.includes("geocoding-api") && u.includes("name=Berlin"))).toBe(true);
      expect(urls.some((u) => u.includes("latitude=52.52") && u.includes("longitude=13.41"))).toBe(true);
      expect(urls.some((u) => u.includes("999"))).toBe(false);
      const body = (await r.json()) as { context?: { weather?: { tempC?: number } } };
      expect(body.context?.weather?.tempC).toBe(18);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
