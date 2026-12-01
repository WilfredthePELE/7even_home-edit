// Generate PWA app icons (192 + 512) as PNG using pure Node (zlib + manual PNG chunks)
import zlib from 'zlib';
import fs from 'fs';
import path from 'path';

function crc32(buf) {
  let table = crc32.table;
  if (!table) {
    table = crc32.table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
  }
  let crc = -1;
  for (let i = 0; i < buf.length; i++) crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xff];
  return (crc ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function makeIcon(size) {
  // RGBA canvas
  const px = Buffer.alloc(size * size * 4);
  const bg = [10, 13, 20, 255];        // #0a0d14 dark navy
  const orange = [249, 115, 22, 255];  // orange-500
  const amber = [245, 158, 11, 255];   // amber-500

  const w = size, h = size;
  const R = size * 0.22; // corner radius

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      // Rounded-rect mask
      const rx = Math.min(x, w - 1 - x), ry = Math.min(y, h - 1 - y);
      const inside = rx >= R || ry >= R || ((R - rx) ** 2 + (R - ry) ** 2 <= R * R);
      if (!inside) { px[i + 3] = 0; continue; }
      px[i] = bg[0]; px[i + 1] = bg[1]; px[i + 2] = bg[2]; px[i + 3] = 255;
    }
  }

  // Draw "7" as 7-segment style: top horizontal bar + upper-right vertical bar
  const u = size / 100; // unit
  const barThick = 14 * u;
  const topBar = { x0: 22 * u, x1: 78 * u, y0: 26 * u, y1: 26 * u + barThick };
  const rightBar = { x0: 64 * u, x1: 64 * u + barThick, y0: 26 * u + barThick, y1: 62 * u };

  // Vertical gradient orange -> amber
  for (let y = 0; y < h; y++) {
    const t = y / h;
    const r = Math.round(orange[0] + (amber[0] - orange[0]) * t);
    const g = Math.round(orange[1] + (amber[1] - orange[1]) * t);
    const b = Math.round(orange[2] + (amber[2] - orange[2]) * t);
    for (let x = 0; x < w; x++) {
      const inTop = x >= topBar.x0 && x <= topBar.x1 && y >= topBar.y0 && y <= topBar.y1;
      const inRight = x >= rightBar.x0 && x <= rightBar.x1 && y >= rightBar.y0 && y <= rightBar.y1;
      if (inTop || inRight) {
        const i = (y * w + x) * 4;
        px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = 255;
      }
    }
  }

  // Raw -> scanlines with filter byte 0
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    px.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 6;  // RGBA
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;

  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  return png;
}

const outDir = path.join(process.cwd(), 'public', 'icons');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'icon-192.png'), makeIcon(192));
fs.writeFileSync(path.join(outDir, 'icon-512.png'), makeIcon(512));
console.log('Icons written:', fs.readdirSync(outDir).join(', '));
