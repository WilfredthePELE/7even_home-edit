/** Small, deterministic image measurements. No timers or device permissions here. */
export interface GrayFrame { pixels: Uint8Array; width: number; height: number }
export function grayscale(data: Uint8ClampedArray, width: number, height: number): GrayFrame {
  const pixels = new Uint8Array(width * height);
  for (let i = 0; i < pixels.length; i++) pixels[i] = .299 * data[i * 4] + .587 * data[i * 4 + 1] + .114 * data[i * 4 + 2];
  return { pixels, width, height };
}
export function quality(frame: GrayFrame) {
  const { pixels: p, width: w, height: h } = frame;
  let sum = 0, edge = 0, n = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x; sum += p[i];
    const lap = 4 * p[i] - p[i - 1] - p[i + 1] - p[i - w] - p[i + w]; edge += lap * lap; n++;
  }
  return { light: sum / n, detail: edge / n };
}
export function difference(a: GrayFrame, b: GrayFrame) {
  if (a.pixels.length !== b.pixels.length) return Infinity;
  let total = 0; for (let i = 0; i < a.pixels.length; i++) total += Math.abs(a.pixels[i] - b.pixels[i]);
  return total / a.pixels.length;
}
/** Positive x means the camera moved right: current's left overlaps previous's right. */
export function alignFrames(a: GrayFrame, b: GrayFrame, direction = 0) {
  if(a.width!==b.width || a.height!==b.height) throw new Error('Frame sizes must match');
  const w = a.width, h = a.height, limit = Math.floor(w * .7);
  let best = { x: 0, y: 0, score: -1 };
  for (let dy = -3; dy <= 3; dy++) for (let dx = -limit; dx <= limit; dx++) {
    if (direction && dx * direction < 0) continue;
    let n = 0, sa = 0, sb = 0, aa = 0, bb = 0, ab = 0;
    for (let y = 6; y < h - 6; y += 3) for (let x = Math.max(4, -dx + 4); x < Math.min(w - 4, w - dx - 4); x += 3) {
      const av = a.pixels[y * w + x + dx], bv = b.pixels[(y + dy) * w + x];
      n++; sa += av; sb += bv; aa += av * av; bb += bv * bv; ab += av * bv;
    }
    const variance = Math.sqrt((aa - sa * sa / n) * (bb - sb * sb / n));
    const score = variance > 1 ? (ab - sa * sb / n) / variance : -1;
    if (score > best.score) best = { x: dx, y: dy, score };
  }
  return best;
}
export type Guidance = 'dark' | 'bright' | 'detail' | 'steady' | 'move' | 'overlap' | 'level' | 'ready';
export class CaptureGate {
  previous?: GrayFrame;
  reference?: GrayFrame;
  steadySince = 0;
  direction = 0;
  lastCapture = -Infinity;
  reset(reference?: GrayFrame) { this.previous = undefined; this.reference = reference; this.steadySince = 0; this.lastCapture = -Infinity; this.direction = 0; }
  inspect(frame: GrayFrame, now: number): { capture: boolean; guidance: Guidance } {
    const q = quality(frame), movement = this.previous ? difference(this.previous, frame) : Infinity;
    this.previous = frame;
    if (movement > 5) this.steadySince = now;
    if (q.light < 24) return { capture: false, guidance: 'dark' };
    if (q.light > 238) return { capture: false, guidance: 'bright' };
    if (q.detail < 35) return { capture: false, guidance: 'detail' };
    if (now - this.steadySince < 600 || now - this.lastCapture < 900) return { capture: false, guidance: 'steady' };
    if (this.reference) {
      const match = alignFrames(this.reference, frame);
      if (match.score < .72) return { capture: false, guidance: 'overlap' };
      if (Math.abs(match.y) > 2) return { capture: false, guidance: 'level' };
      if (Math.abs(match.x) < frame.width * .18) return { capture: false, guidance: 'move' };
      if (Math.abs(match.x) > frame.width * .5 || (this.direction && match.x * this.direction < 0)) return { capture: false, guidance: 'overlap' };
      this.direction = Math.sign(match.x);
    }
    this.reference = frame; this.lastCapture = now; this.steadySince = now;
    return { capture: true, guidance: 'ready' };
  }
}
