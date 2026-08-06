// Zero-dependency PWA icon generator.
// Draws the Hyperload mark — butter-yellow rounded tile + black "H" — at
// the requested sizes and writes real PNGs (manual chunk encoding + zlib).
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const outDir = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "icons");
mkdirSync(outDir, { recursive: true });

// --- CRC32 (table-based, no dependencies) -----------------------------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const typeBuf = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePng(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0; // filter: none
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// Butter gradient (top → bottom) + black "H" — matches the logo-3d tile.
const TOP = [251, 243, 208]; // #fbf3d0
const BOTTOM = [223, 188, 61]; // #dfbc3d
const EDGE = [168, 133, 30]; // #a8851e
const BLACK = [33, 28, 16]; // #211c10

// --- Drawing ----------------------------------------------------------
function drawIcon(size, { maskable = false } = {}) {
  const px = Buffer.alloc(size * size * 4);
  const inset = maskable ? Math.round(size * 0.1) : 0; // maskable safe zone
  const radius = Math.round(size * 0.22);

  // Rounded-square background — vertical butter gradient with a darker
  // bottom band for the 3D tile edge.
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let alpha = 255;
      // rounded corner test
      const dx = Math.max(0, Math.abs(x - size / 2) - (size / 2 - radius));
      const dy = Math.max(0, Math.abs(y - size / 2) - (size / 2 - radius));
      if (dx * dx + dy * dy > radius * radius) alpha = 0;
      // subtle 1px anti-alias on the edge
      else if (dx * dx + dy * dy > (radius - 1.5) * (radius - 1.5)) alpha = 90;

      // vertical butter gradient; the last 18% eases to a darker edge tone
      // for the 3D tile depth
      const t = y / size;
      let r = TOP[0] + (BOTTOM[0] - TOP[0]) * t;
      let g = TOP[1] + (BOTTOM[1] - TOP[1]) * t;
      let b = TOP[2] + (BOTTOM[2] - TOP[2]) * t;
      if (t > 0.82) {
        const e = (t - 0.82) / 0.18;
        r += (EDGE[0] - r) * e;
        g += (EDGE[1] - g) * e;
        b += (EDGE[2] - b) * e;
      }

      const i = (y * size + x) * 4;
      px[i] = Math.round(r);
      px[i + 1] = Math.round(g);
      px[i + 2] = Math.round(b);
      px[i + 3] = alpha;
    }
  }

  // Black "H" — three bars
  const u = size / 512; // design units
  const barW = Math.round(76 * u);
  const barTop = Math.round(112 * u) + inset;
  const barBottom = Math.round(400 * u) - inset;
  const leftX = Math.round(150 * u) + inset;
  const rightX = Math.round(286 * u) + inset;
  const crossTop = Math.round(224 * u);
  const crossBottom = Math.round(288 * u);

  const paint = (x, y, w, h) => {
    for (let yy = Math.max(0, y); yy < Math.min(size, y + h); yy++) {
      for (let xx = Math.max(0, x); xx < Math.min(size, x + w); xx++) {
        const i = (yy * size + xx) * 4;
        px[i] = BLACK[0];
        px[i + 1] = BLACK[1];
        px[i + 2] = BLACK[2];
        px[i + 3] = 255;
      }
    }
  };

  paint(leftX, barTop, barW, barBottom - barTop);
  paint(rightX, barTop, barW, barBottom - barTop);
  paint(leftX, crossTop, rightX - leftX + barW, crossBottom - crossTop);

  return encodePng(size, px);
}

writeFileSync(join(outDir, "icon-192.png"), drawIcon(192));
writeFileSync(join(outDir, "icon-512.png"), drawIcon(512));
writeFileSync(join(outDir, "icon-maskable-512.png"), drawIcon(512, { maskable: true }));
console.log("Icons written to public/icons/");
