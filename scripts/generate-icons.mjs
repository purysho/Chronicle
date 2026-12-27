#!/usr/bin/env node
/**
 * Generates Chronicle's PWA icons with zero dependencies: a tiny RGBA canvas and
 * a zlib PNG encoder.
 * Outputs: public/icons/icon-192.png, public/icons/icon-512.png and the 1024px
 * desktop packaging icon at build/icon.png (used by electron-builder).
 *
 * The README hero (docs/assets/hero.png) and the 1600x900 repository social
 * preview (public/icons/social-preview.png) are rendered from real production
 * screenshots by `npm run capture:brand` (scripts/capture-brand.mjs).
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'public', 'icons');

const NAVY = [23, 48, 71];
const TEAL = [20, 103, 95];
const BRASS = [214, 163, 74];
const CREAM = [250, 248, 243];

/* ------------------------------- PNG encoder ------------------------------ */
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
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function encodePng(width, height, rgba) {
  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0; // filter: none
    Buffer.from(rgba.buffer, rgba.byteOffset + y * width * 4, width * 4).copy(raw, y * stride + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/* ------------------------------ Tiny RGBA canvas --------------------------- */
class Canvas {
  constructor(w, h, bg = [0, 0, 0, 0]) {
    this.w = w;
    this.h = h;
    this.data = new Uint8Array(w * h * 4);
    if (bg[3] !== 0) this.fillRect(0, 0, w, h, bg);
  }

  blend(x, y, [r, g, b, a]) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || a <= 0) return;
    const i = (y * this.w + x) * 4;
    const sa = a / 255;
    const da = this.data[i + 3] / 255;
    const oa = sa + da * (1 - sa);
    if (oa <= 0) return;
    this.data[i] = Math.round((r * sa + this.data[i] * da * (1 - sa)) / oa);
    this.data[i + 1] = Math.round((g * sa + this.data[i + 1] * da * (1 - sa)) / oa);
    this.data[i + 2] = Math.round((b * sa + this.data[i + 2] * da * (1 - sa)) / oa);
    this.data[i + 3] = Math.round(oa * 255);
  }

  /** Fill pixels whose 2x2 subsamples satisfy `inside(px, py)`. Gives light AA. */
  fillShape(x0, y0, x1, y1, inside, color) {
    const minX = Math.max(0, Math.floor(x0) - 1);
    const maxX = Math.min(this.w - 1, Math.ceil(x1) + 1);
    const minY = Math.max(0, Math.floor(y0) - 1);
    const maxY = Math.min(this.h - 1, Math.ceil(y1) + 1);
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        let hits = 0;
        for (const [ox, oy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {
          if (inside(x + ox, y + oy)) hits++;
        }
        if (hits > 0) this.blend(x, y, [color[0], color[1], color[2], (color[3] ?? 255) * (hits / 4)]);
      }
    }
  }

  fillRect(x, y, w, h, color) {
    this.fillShape(x, y, x + w, y + h, (px, py) => px >= x && px <= x + w && py >= y && py <= y + h, color);
  }

  fillRoundRect(x, y, w, h, r, color) {
    const x1 = x + w;
    const y1 = y + h;
    this.fillShape(x, y, x1, y1, (px, py) => {
      if (px < x || px > x1 || py < y || py > y1) return false;
      const nx = Math.min(Math.max(px, x + r), x1 - r);
      const ny = Math.min(Math.max(py, y + r), y1 - r);
      return (px - nx) ** 2 + (py - ny) ** 2 <= r * r;
    }, color);
  }

  fillCircle(cx, cy, r, color) {
    this.fillShape(cx - r, cy - r, cx + r, cy + r, (px, py) => (px - cx) ** 2 + (py - cy) ** 2 <= r * r, color);
  }

  stroke(x1, y1, x2, y2, thickness, color) {
    const r = thickness / 2;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len2 = dx * dx + dy * dy || 1;
    this.fillShape(
      Math.min(x1, x2) - r,
      Math.min(y1, y2) - r,
      Math.max(x1, x2) + r,
      Math.max(y1, y2) + r,
      (px, py) => {
        const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
        const qx = x1 + t * dx;
        const qy = y1 + t * dy;
        return (px - qx) ** 2 + (py - qy) ** 2 <= r * r;
      },
      color
    );
  }
}

/* -------------------------------- Icon art -------------------------------- */
function buildIcon(size) {
  const c = new Canvas(size, size);
  const S = (v) => v * size;
  c.fillRoundRect(0, 0, size, size, S(0.21), NAVY);
  // Subtle teal glow block in the lower-left corner of the tile.
  c.fillCircle(S(0.16), S(0.88), S(0.22), [20, 103, 95, 70]);
  // Timeline axis.
  c.stroke(S(0.25), S(0.5), S(0.75), S(0.5), S(0.052), TEAL);
  // Upper and lower chronological bars.
  c.stroke(S(0.3), S(0.375), S(0.7), S(0.375), S(0.036), CREAM);
  c.stroke(S(0.385), S(0.632), S(0.615), S(0.632), S(0.036), CREAM);
  // Timeline markers: 1832 (white), 1918 (brass), 1928 (white).
  c.fillCircle(S(0.297), S(0.5), S(0.048), CREAM);
  c.fillCircle(S(0.5), S(0.5), S(0.058), BRASS);
  c.fillCircle(S(0.703), S(0.5), S(0.048), CREAM);
  // Brass pointer above the centre marker.
  c.stroke(S(0.5), S(0.3), S(0.5), S(0.425), S(0.028), BRASS);
  return c;
}

/* --------------------------------- Output --------------------------------- */
fs.mkdirSync(OUT_DIR, { recursive: true });

for (const size of [192, 512]) {
  const canvas = buildIcon(size);
  const file = path.join(OUT_DIR, `icon-${size}.png`);
  fs.writeFileSync(file, encodePng(size, size, canvas.data));
  console.log(`wrote ${path.relative(ROOT, file)} (${size}x${size})`);
}

// Desktop packaging icon: electron-builder converts this PNG to .ico (Windows)
// and .icns (macOS) and uses it for the Linux desktop entry.
const BUILD_DIR = path.join(ROOT, 'build');
fs.mkdirSync(BUILD_DIR, { recursive: true });
const desktopSize = 1024;
const desktopIcon = buildIcon(desktopSize);
const desktopFile = path.join(BUILD_DIR, 'icon.png');
fs.writeFileSync(desktopFile, encodePng(desktopSize, desktopSize, desktopIcon.data));
console.log(`wrote ${path.relative(ROOT, desktopFile)} (${desktopSize}x${desktopSize})`);
