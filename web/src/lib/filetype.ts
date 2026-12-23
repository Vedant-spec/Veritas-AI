// Content sniffing by magic bytes. The client-supplied MIME type and extension are never trusted.
export type Sniffed = { mime: "image/jpeg" | "image/png" | "image/webp" | "video/mp4" | "video/webm"; family: "image" | "video"; ext: string };

export function sniff(b: Buffer): Sniffed | null {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: "image/jpeg", family: "image", ext: "jpg" };
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: "image/png", family: "image", ext: "png" };
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return { mime: "image/webp", family: "image", ext: "webp" };
  if (b.toString("latin1", 4, 8) === "ftyp") {
    const brand = b.toString("latin1", 8, 12);
    if (/^(isom|iso2|mp41|mp42|avc1|M4V |qt  |MSNV|dash)/.test(brand)) return { mime: "video/mp4", family: "video", ext: "mp4" };
    return null;
  }
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return { mime: "video/webm", family: "video", ext: "webm" };
  return null;
}
