import { describe, expect, it } from "vitest";
import { base64ToBytes, bytesToBase64, createStoredZip, readStoredZip } from "../src/zip";

function u8(text: string): Uint8Array {
  return Uint8Array.from(text.split("").map((c) => c.charCodeAt(0)));
}

describe("stored ZIP writer", () => {
  it("writes local headers and a central directory", () => {
    const zip = createStoredZip([
      { name: "manifest.json", data: u8("{\"ok\":true}") },
      { name: "photos/a.txt", data: u8("hello") },
    ]);
    const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    // End-of-central-directory signature is the last 22 bytes.
    expect(view.getUint32(zip.length - 22, true)).toBe(0x06054b50);
    expect(view.getUint16(zip.length - 12, true)).toBe(2); // entries
    const text = new TextDecoder().decode(zip);
    expect(text).toContain("manifest.json");
    expect(text).toContain("photos/a.txt");
    expect(text).toContain("hello");
  });

  it("base64-encodes binary bytes", () => {
    expect(bytesToBase64(Uint8Array.from([0, 1, 2, 3, 254, 255]))).toBe("AAECA/7/");
  });
});

describe("stored ZIP reader (T-123 backup restore)", () => {
  it("round-trips text and binary entries through the writer", () => {
    const photo = Uint8Array.from([0xff, 0xd8, 0x00, 0x10, 0x7f, 0x80, 0xfe]);
    const zip = createStoredZip([
      { name: "manifest.json", data: u8("{\"app\":\"StyleMe\"}") },
      { name: "photos/g_1_cutout.jpg", data: photo },
    ]);
    const entries = readStoredZip(zip);
    expect([...entries.keys()]).toEqual(["manifest.json", "photos/g_1_cutout.jpg"]);
    expect(new TextDecoder().decode(entries.get("manifest.json"))).toBe("{\"app\":\"StyleMe\"}");
    expect(Array.from(entries.get("photos/g_1_cutout.jpg")!)).toEqual(Array.from(photo));
  });

  it("rejects non-zip bytes and CRC corruption", () => {
    expect(() => readStoredZip(u8("not a zip at all, definitely not"))).toThrow();
    const zip = createStoredZip([{ name: "a.txt", data: u8("hello") }]);
    // Flip a byte inside the entry payload: data starts at 30 + name length.
    const dataAt = 30 + "a.txt".length;
    const tampered = zip.slice();
    tampered[dataAt] = 0x58; // 'h' -> 'X' breaks the CRC
    expect(() => readStoredZip(tampered)).toThrow(/CRC/);
  });

  it("base64 round-trips binary bytes", () => {
    const bytes = Uint8Array.from([0, 1, 2, 3, 254, 255, 128, 64, 7]);
    expect(Array.from(base64ToBytes(bytesToBase64(bytes)))).toEqual(Array.from(bytes));
    expect(base64ToBytes("AAECA/7/")).toEqual(Uint8Array.from([0, 1, 2, 3, 254, 255]));
  });
});
