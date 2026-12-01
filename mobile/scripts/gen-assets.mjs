// Generate Expo app assets: icon.png (1024), adaptive-icon.png (1024), splash.png (1284x2778)
import zlib from 'zlib';
import fs from 'fs';
import path from 'path';

function crc32(buf) {
  let table = crc32.table || (crc32.table = (() => {
    const t = [];
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })());
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}
function png(w, h, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const comp = zlib.deflateSync(raw);
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', comp), chunk('IEND', Buffer.alloc(0))]);
}
function roundedSquare(size, bg, fg, label) {
  const buf = Buffer.alloc(size * size * 4);
  const r = Math.floor(size * 0.22);
  const cx = size / 2, cy = size / 2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4;
    const inside = x >= r && x < size - r && y >= r && y < size - r;
    const corner = !inside && (Math.pow(x - (x < cx ? r : size - r), 2) + Math.pow(y - (y < cy ? r : size - r), 2) <= r * r);
    if (inside || corner) { buf[i] = fg[0]; buf[i+1] = fg[1]; buf[i+2] = fg[2]; buf[i+3] = 255; }
    else { buf[i] = bg[0]; buf[i+1] = bg[1]; buf[i+2] = bg[2]; buf[i+3] = 255; }
  }
  return buf;
}
// Draw a "7" digit as orange on dark for icon
function withSeven(size, base) {
  const buf = Buffer.from(base);
  const o = [249, 115, 22]; // orange
  const bar = Math.floor(size * 0.10);
  const topY = Math.floor(size * 0.24), botY = Math.floor(size * 0.72);
  const leftX = Math.floor(size * 0.26), rightX = Math.floor(size * 0.74);
  const diag = (x, y) => (x - leftX) / (rightX - leftX) >= (y - topY) / (botY - topY);
  for (let y = topY; y < botY; y++) for (let x = leftX; x < rightX; x++) {
    const onTop = y < topY + bar;
    const onStem = x > rightX - bar * 1.6 && x < rightX - bar * 0.4 && y > topY + bar;
    const onDiag = diag(x, y) && y < topY + bar * 2.2 && x < rightX - bar;
    if (onTop || onStem || onDiag) { const i = (y * size + x) * 4; buf[i] = o[0]; buf[i+1] = o[1]; buf[i+2] = o[2]; buf[i+3] = 255; }
  }
  return buf;
}

const ORANGE = [249, 115, 22], DARK = [10, 13, 20], WHITE = [255, 255, 255];

function main(accent) {
  const icon = png(1024, 1024, Buffer.from(withSeven(1024, roundedSquare(1024, DARK, accent, '7'))));
  const adaptive = png(1024, 1024, Buffer.from(roundedSquare(1024, DARK, accent, '7')));
  // splash: full 1242x2436, draw the rounded square centered
  const sw = 1242, sh = 2436;
  const splashBuf = Buffer.alloc(sw * sh * 4);
  for (let i = 0; i < sw * sh; i++) { const o = i*4; splashBuf[o]=DARK[0]; splashBuf[o+1]=DARK[1]; splashBuf[o+2]=DARK[2]; splashBuf[o+3]=255; }
  const sq = roundedSquare(900, DARK, accent, '7');
  const offX = Math.floor((sw-900)/2), offY = Math.floor((sh-900)/2);
  for (let y=0;y<900;y++) for (let x=0;x<900;x++){ const si=(y*900+x)*4; const di=((offY+y)*sw+(offX+x))*4; splashBuf[di]=sq[si]; splashBuf[di+1]=sq[si+1]; splashBuf[di+2]=sq[si+2]; splashBuf[di+3]=255; }
  fs.mkdirSync(path.join(process.cwd(), 'assets'), { recursive: true });
  fs.writeFileSync('assets/icon.png', icon);
  fs.writeFileSync('assets/adaptive-icon.png', adaptive);
  fs.writeFileSync('assets/splash.png', png(sw, sh, splashBuf));
  console.log('assets written');
}
main(process.argv[2] === 'host' ? [16, 185, 129] : ORANGE);
