// Sculpt: turns flat shapes into lit "photo cut-outs".
// A shape is drawn in white, its distance-to-edge becomes a height, the height
// becomes normals, and a flash light from the upper left does the rest.

export function makeCanvas(w, h, read = false) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  c.g = c.getContext('2d', { willReadFrequently: read });
  return c;
}

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hash = (x, y) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let u = x - xi, v = y - yi;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, n = 4) {
  let s = 0, a = 0.5, t = 0;
  for (let i = 0; i < n; i++) { s += a * noise(x, y); t += a; a *= 0.5; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; }
  return s / t;
}
// distance to the nearest scattered point: pits, polyps, scales
export function cells(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let m = 9;
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
    const dx = xi + i + hash(xi + i, yi + j) - x, dy = yi + j + hash(xi + i + 57, yi + j + 113) - y;
    const d = dx * dx + dy * dy; if (d < m) m = d;
  }
  return Math.sqrt(m);
}
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// closed smooth curve through points
export function blob(g, pts, closed = true) {
  const n = pts.length, P = i => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
  g.beginPath(); g.moveTo(...pts[0]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2);
    g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  if (closed) g.closePath();
}

function blur(a, w, h, r) {
  if (r < 1) return a;
  const o = new Float32Array(a.length), k = 1 / (2 * r + 1);
  for (let y = 0; y < h; y++) {
    let s = 0; const q = y * w;
    for (let i = -r; i <= r; i++) s += a[q + clamp(i, 0, w - 1)];
    for (let x = 0; x < w; x++) { o[q + x] = s * k; s += a[q + Math.min(w - 1, x + r + 1)] - a[q + Math.max(0, x - r)]; }
  }
  const z = new Float32Array(a.length);
  for (let x = 0; x < w; x++) {
    let s = 0;
    for (let i = -r; i <= r; i++) s += o[clamp(i, 0, h - 1) * w + x];
    for (let y = 0; y < h; y++) { z[y * w + x] = s * k; s += o[Math.min(h - 1, y + r + 1) * w + x] - o[Math.max(0, y - r) * w + x]; }
  }
  return z;
}

const LX = -0.42, LY = -0.62, LZ = 0.66;

export class Plate {
  constructor(w, h, ss = 2) {
    this.w = w; this.h = h; this.ss = ss; this.W = Math.round(w * ss); this.H = Math.round(h * ss);
    this.rgb = new Float32Array(this.W * this.H * 3); this.a = new Float32Array(this.W * this.H);
    this.mask = makeCanvas(this.W, this.H, true);
  }
  // draw(g): paint the shape in white, in logical units
  // R: how round it is · color(x,y,d,lit): 0-255 rgb · bump(x,y): extra height
  part({ draw, R = 10, color, bump, soft = 1, gloss = 0, ambient = 0.3, shadow = 0, alpha = 1, power = 1 }) {
    const { W, H, ss } = this, g = this.mask.g;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.scale(ss, ss);
    g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 1;
    draw(g);
    const px = g.getImageData(0, 0, W, H).data;
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0, i = 3; y < H; y++) for (let x = 0; x < W; x++, i += 4) if (px[i]) {
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (x1 < 0) return this;
    const pad = Math.ceil(2 + shadow * ss * 2);
    const ox = x0 - pad, oy = y0 - pad, w = x1 - x0 + 1 + pad * 2, h = y1 - y0 + 1 + pad * 2;
    const m = new Float32Array(w * h), d = new Float32Array(w * h);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const v = px[(y * W + x) * 4 + 3] / 255, i = (y - oy) * w + x - ox; m[i] = v; d[i] = v > 0.5 ? 1e6 : 0;
    }
    // distance to the edge; the plate's own border does not count as an edge
    const D = Math.SQRT2;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x; if (!d[i]) continue;
      const L = x + ox > 0, T = y + oy > 0;
      if (L) d[i] = Math.min(d[i], d[i - 1] + 1);
      if (T) d[i] = Math.min(d[i], d[i - w] + 1, d[i - w + 1] + D);
      if (L && T) d[i] = Math.min(d[i], d[i - w - 1] + D);
    }
    for (let y = h - 2; y > 0; y--) for (let x = w - 2; x > 0; x--) {
      const i = y * w + x; if (!d[i]) continue;
      const Rr = x + ox < W - 1, B = y + oy < H - 1;
      if (Rr) d[i] = Math.min(d[i], d[i + 1] + 1);
      if (B) d[i] = Math.min(d[i], d[i + w] + 1, d[i + w - 1] + D);
      if (Rr && B) d[i] = Math.min(d[i], d[i + w + 1] + D);
    }
    let z = new Float32Array(w * h); const RR = R * ss;
    for (let i = 0; i < z.length; i++) if (d[i]) { const t = 1 - Math.min(1, d[i] / RR); z[i] = RR * Math.sqrt(1 - t * t); }
    const br = Math.round(soft * ss); z = blur(blur(z, w, h, br), w, h, br);
    if (bump) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) z[y * w + x] += ss * bump((x + ox) / ss, (y + oy) / ss);
    if (shadow) {
      const s = blur(m, w, h, Math.round(shadow * ss)), off = Math.round(shadow * ss * 0.6);
      for (let y = off; y < h; y++) for (let x = off; x < w; x++) {
        const X = x + ox, Y = y + oy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
        const k = 1 - 0.75 * s[(y - off) * w + x - off], q = (Y * W + X) * 3;
        this.rgb[q] *= k; this.rgb[q + 1] *= k; this.rgb[q + 2] *= k;
      }
    }
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x; if (!m[i]) continue;
      const X = x + ox, Y = y + oy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      let nx = (z[i - 1] - z[i + 1]) * 0.5, ny = (z[i - w] - z[i + w]) * 0.5, nz = 1;
      const l = 1 / Math.hypot(nx, ny, 1); nx *= l; ny *= l; nz *= l;
      const dif = Math.max(0, nx * LX + ny * LY + nz * LZ);
      const c = color(X / ss, Y / ss, d[i] / ss, dif);
      const lit = (ambient + (1 - ambient) * 1.35 * dif) * power;
      const hz = Math.max(0, nx * -0.24 + ny * -0.36 + nz * 0.9), sp = gloss ? gloss * 255 * hz ** 40 : 0;
      const al = m[i] * (c.length > 3 ? c[3] : 1) * alpha, p = Y * W + X, q = p * 3, na = al + this.a[p] * (1 - al);
      if (!na) continue;
      for (let k = 0; k < 3; k++) this.rgb[q + k] = ((c[k] * lit + sp) * al + this.rgb[q + k] * this.a[p] * (1 - al)) / na;
      this.a[p] = na;
    }
    return this;
  }
  toCanvas(grain = 7) {
    const { W, H, ss, w, h } = this, big = makeCanvas(W, H), im = big.g.createImageData(W, H), r = rng(W * 7 + H);
    for (let p = 0; p < W * H; p++) {
      const n = (r() - 0.5) * grain * 2;
      for (let k = 0; k < 3; k++) im.data[p * 4 + k] = this.rgb[p * 3 + k] + n;
      im.data[p * 4 + 3] = this.a[p] * 255;
    }
    big.g.putImageData(im, 0, 0);
    if (ss === 1) return big;
    const out = makeCanvas(w, h); out.g.imageSmoothingQuality = 'high'; out.g.drawImage(big, 0, 0, w, h);
    return out;
  }
}
