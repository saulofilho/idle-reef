// The world: who comes, how they swim, and the last mile to a 1998 display.
import { makeCanvas, clamp, step, rng } from './sculpt.js';
import { leftBank, rightBank } from './reef.js';
import { SPECIES, sprites, tentacles } from './fauna.js';

let banks;
const getBanks = () => banks ||= [leftBank(), rightBank()];
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];

// Bends a flat sprite like a card: each column is turned by its own angle, so
// a tail that swings toward you really gets shorter and taller.
const card = makeCanvas(1100, 640);
function swimCard(img, o) {
  const { scale: s, phase, amp, yaw, mode } = o, w = img.width, h = img.height, g = card.g;
  const W = Math.ceil(w * s) + 8, pad = Math.ceil(h * s * 0.3) + 4, H = Math.ceil(h * s) + pad * 2;
  if (card.width < W || card.height < H) { card.width = Math.max(card.width, W); card.height = Math.max(card.height, H); }
  g.clearRect(0, 0, W + 4, H + 4); g.imageSmoothingEnabled = true;
  const X = new Float32Array(w + 1), Z = new Float32Array(w + 1), Y = new Float32Array(w + 1);
  let x = 0, z = 0, mid = 0;
  for (let i = 0; i <= w; i++) { // i runs from the nose (right edge) to the tail
    const u = i / w; X[i] = x; Z[i] = z; if (i === w >> 1) mid = z;
    let th = yaw;
    if (mode === 'side') th += amp * u ** 1.5 * Math.sin(phase - u * 4);
    else Y[i] = amp * h * s * (mode === 'wing' ? 0.35 * Math.sin(phase - u * 3.4) * step(1, 0.45, u) : u * u * Math.sin(phase - u * 2.6));
    x += Math.cos(th) * s; z += Math.sin(th) * s;
  }
  const L = X[w], x0 = (W + L) / 2; let i = 0;
  for (let c = 0; c < L; c++) {
    while (i < w - 1 && X[i + 1] < c) i++;
    let j = i; while (j < w - 1 && X[j + 1] < c + 1) j++;
    const k = s / (1 + (Z[i] - mid) / (w * s * 3.2)), hh = h * k;
    g.drawImage(img, w - 1 - j, 0, j - i + 1, h, Math.round(x0 - c - 1), pad + (h * s - hh) / 2 + Y[i], 1, hh);
  }
  return { W, H, L, X, x0, pad };
}

const KIND = {
  blotch: { s: [0.72, 1], v: [22, 38], amp: 0.8, hz: 1.5, mode: 'side' },
  chevron: { s: [0.66, 0.92], v: [20, 34], amp: 0.8, hz: 1.4, mode: 'side' },
  trigger: { s: [0.78, 1.05], v: [18, 32], amp: 0.6, hz: 0.9, mode: 'side' },
  anthias: { s: [0.34, 0.6], v: [44, 52], amp: 1, hz: 3, mode: 'side' },
  ray: { s: [0.6, 0.85], v: [26, 34], amp: 0.6, hz: 0.45, mode: 'wing' },
  dolphin: { s: [0.95, 1.2], v: [74, 96], amp: 0.26, hz: 0.7, mode: 'dorsal' },
  turtle: { s: [0.75, 0.95], v: [15, 20], amp: 0, hz: 0.3, mode: 'dorsal' },
  whale: { s: [1.15, 1.15], v: [34, 34], amp: 0.13, hz: 0.11, mode: 'dorsal' }
};

class Swimmer {
  constructor(id, W, H, o = {}) {
    const k = KIND[id]; this.id = id; this.k = k; this.img = sprites(id); this.t = rnd(0, 9);
    this.s = o.s ?? rnd(...k.s); this.v = o.v ?? rnd(...k.v) * (0.6 + this.s * 0.4); this.dir = o.dir ?? pick([-1, 1]);
    this.half = this.img.body.width * this.s / 2; this.x = this.dir > 0 ? -this.half - (o.back || 0) : W + this.half + (o.back || 0);
    const lo = id === 'whale' ? 0.36 : id === 'ray' ? 0.14 : 0.16, hi = id === 'whale' ? 0.36 : id === 'ray' ? 0.36 : 0.56;
    this.y = this.y0 = o.y ?? H * rnd(lo, hi); this.slope = o.slope ?? (id === 'whale' ? 0 : rnd(-0.12, 0.12));
    this.front = o.front ?? (id === 'whale' ? false : Math.random() < 0.6); this.seen = false; this.wob = rnd(0, 7); this.pace = 1; this.lead = o.lead !== false;
  }
  update(dt, W) {
    this.t += dt; // swim in bursts: a few strokes, then a glide
    const burst = this.id === 'whale' ? 1 : 0.75 + 0.45 * Math.sin(this.t * 0.7 + this.wob); this.pace += (burst - this.pace) * dt;
    this.x += this.dir * this.v * this.pace * dt; this.ph = (this.ph || 0) + dt * this.k.hz * 6.283 * (0.55 + 0.45 * this.pace);
    this.y += this.slope * this.v * dt * Math.sin(this.t * 0.31 + this.wob) + Math.sin(this.t * 0.9 + this.wob) * dt * 2.4;
    this.tilt = this.slope * Math.sin(this.t * 0.31 + this.wob) * 1.6;
    if (this.x > this.half * 0.3 && this.x < W - this.half * 0.3) this.seen = true;
    return this.dir > 0 ? this.x - this.half < W + 10 : this.x + this.half > -10;
  }
  draw(g) {
    const { k, s, img } = this, side = k.mode === 'side', yaw = side ? 0.34 * Math.sin(this.t * 0.33 + this.wob) : 0;
    g.save(); g.translate(this.x, this.y); g.scale(this.dir, 1); g.rotate(this.tilt);
    const limb = (im, x, y, a, px = 0.5, py = 0.06) => { g.save(); g.translate((x - img.body.width / 2) * s, (y - img.body.height / 2) * s); g.rotate(a); g.scale(s, s); g.drawImage(im, -im.width * px, -im.height * py); g.restore(); };
    if (this.id === 'turtle') { limb(img.fore, 128, 62, 0.5 - Math.sin(this.ph) * 0.7); limb(img.hind, 38, 66, 0.7 + Math.sin(this.ph) * 0.3); }
    const c = swimCard(img.body, { scale: s, phase: this.ph, amp: k.amp * (0.6 + 0.4 * this.pace), yaw, mode: k.mode });
    g.drawImage(card, 0, 0, c.W, c.H, -c.W / 2, -c.H / 2, c.W, c.H);
    if (this.id === 'turtle') { limb(img.fore, 138, 64, 0.35 + Math.sin(this.ph) * 0.75); limb(img.hind, 50, 68, 0.6 - Math.sin(this.ph) * 0.3); }
    if (img.fin) { // the near pectoral fin, always busy
      const n = Math.round(img.body.width - img.at[0]), fx = c.x0 - c.X[n] - c.W / 2, f = 0.7 + 0.3 * Math.sin(this.ph * 2.3), q = s * Math.cos(yaw);
      g.translate(fx, (img.at[1] - img.body.height / 2) * s); g.rotate(-0.25 * f); g.scale(q * f, s); g.drawImage(img.fin, -img.fin.width + 4, -4);
    }
    g.restore();
  }
}

class Drifter { // things that go up and down instead of across
  constructor(id, W, H) {
    this.id = id; this.img = sprites(id); this.t = 0; this.wob = rnd(0, 7); this.dir = pick([-1, 1]); this.s = id === 'jelly' ? rnd(0.7, 1) : rnd(0.52, 0.68);
    this.x = W * rnd(0.52, 0.66); this.y = H + 90; this.goal = H * rnd(0.6, 0.72); this.front = true; this.seen = false; this.H = H; this.stay = rnd(20, 32);
  }
  update(dt) {
    this.t += dt; const p = this.t * 2.1;
    if (this.id === 'jelly') { this.pulse = Math.max(0, Math.sin(p)); this.y -= (5 + 26 * Math.max(0, Math.cos(p)) ** 2) * dt; this.x += Math.sin(this.t * 0.2 + this.wob) * 6 * dt; }
    else { const to = this.t > this.stay ? this.H + 120 : this.goal; this.y += clamp(to - this.y, -17, 17) * dt * 1.1; this.x += (Math.sin(this.t * 0.35 + this.wob) * 9 + 1.5 * this.dir) * dt; }
    if (this.y < this.H * 0.88) this.seen = true;
    return this.id === 'jelly' ? this.y > -110 : this.t < this.stay || this.y < this.H + 100;
  }
  draw(g) {
    const b = this.img.body; g.save(); g.translate(this.x, this.y + (this.id === 'jelly' ? 0 : Math.sin(this.t * 1.3) * 3)); g.scale(this.s * this.dir, this.s);
    if (this.id === 'jelly') {
      const q = this.pulse; g.rotate(0.12 * Math.sin(this.t * 0.3 + this.wob)); g.translate(-55, -40); tentacles(g, this.t * 1.4, 1);
      g.translate(55, 62); g.scale(1.06 - 0.2 * q, 0.94 + 0.12 * q); g.drawImage(b, -55, -62);
    } else { g.rotate(0.07 * Math.sin(this.t * 0.8 + this.wob)); g.drawImage(b, -b.width / 2, -b.height / 2); }
    g.restore();
  }
}

const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21].map(v => (v + 0.5) / 64 - 0.5);
// levels per channel: 256 colours is a 6×6×6 cube, High Color is 5-6-5 bits
const DEPTH = { 256: [6, 6, 6], 16: [32, 64, 32] };
const luts = {};
const lut = n => luts[n] ||= (() => { const t = new Uint8Array(64 * 256), st = 255 / (n - 1); for (let b = 0; b < 64; b++) for (let v = 0; v < 256; v++) t[b * 256 + v] = clamp(Math.round((v + BAYER[b] * st * (n === 6 ? 0.85 : 1)) / st), 0, n - 1) * st; for (let b = 0; b < 64; b++) t[b * 256] = 0; return t; })();
function quantize(g, W, H, depth) {
  const n = DEPTH[depth]; if (!n) return;
  const im = g.getImageData(0, 0, W, H), d = im.data, R = lut(n[0]), G = lut(n[1]), B = lut(n[2]);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
    if (!(d[i] | d[i + 1] | d[i + 2])) continue;
    const b = ((y & 7) * 8 + (x & 7)) * 256; d[i] = R[b + d[i]]; d[i + 1] = G[b + d[i + 1]]; d[i + 2] = B[b + d[i + 2]];
  }
  g.putImageData(im, 0, 0);
}

export class World {
  constructor(canvas, { onSeen = () => {}, onBubbles = () => {}, onWhale = () => {} } = {}) {
    this.c = canvas; this.g = canvas.getContext('2d', { willReadFrequently: true }); this.on = { onSeen, onBubbles, onWhale };
    this.depth = '16'; this.size(640, 480); this.reset();
  }
  size(w, h) { this.W = this.c.width = Math.round(w); this.H = this.c.height = Math.round(h); }
  reset() { this.idle = 0; this.actors = []; this.bubbles = []; this.met = new Set(); this.nextVisit = 0; this.nextBubble = 3; this.columns = []; }
  add(id) {
    const { W, H } = this;
    if (id === 'anthias') {
      const dir = pick([-1, 1]), y = H * rnd(0.24, 0.46), v = rnd(44, 52), front = Math.random() < 0.6;
      for (let i = 0; i < 18; i++) this.actors.push(new Swimmer(id, W, H, { dir, y: y + rnd(-46, 46), back: rnd(0, 170), v: v * rnd(0.95, 1.05), slope: 0.05, front, lead: i === 0 }));
    } else if (id === 'seahorse' || id === 'jelly') this.actors.push(new Drifter(id, W, H));
    else { this.actors.push(new Swimmer(id, W, H)); if (id === 'whale') this.on.onWhale(); }
  }
  update(dt) {
    const { W, H } = this; this.idle += dt; const t = this.idle;
    for (const s of SPECIES) if (t >= s.at && !this.met.has(s.id)) {
      // the whale waits for an empty sea
      if (s.id === 'whale' && this.actors.some(a => a.x > 40 && a.x < W - 40 && this.actors.length > 1) && t < s.at + 30) continue;
      this.met.add(s.id); this.add(s.id); this.nextVisit = t + rnd(9, 16);
    }
    const whale = this.actors.some(a => a.id === 'whale'), near = t > SPECIES[9].at - 25 && !this.met.has('whale'); // it goes quiet first
    if (t > this.nextVisit) {
      this.nextVisit = t + rnd(5, 15); const here = new Set(this.actors.map(a => a.id));
      const can = [...this.met].filter(id => !here.has(id) && (id !== 'whale' || Math.random() < 0.12));
      if (!whale && !near && here.size < 3 && can.length) this.add(pick(can));
    }
    this.actors = this.actors.filter(a => { const live = a.update(dt, W); if (a.seen && !a.told) { a.told = true; if (a.lead !== false) this.on.onSeen(a.id); } return live; });
    if (t > this.nextBubble) {
      this.nextBubble = t + rnd(3, 11); const [x, y] = pick([[92, H - 180], [137, H - 80], [190, H - 60], [40, H - 200], [W - 40, H - 190], [W - 120, H - 60]]);
      this.columns.push({ x, y, n: rnd(5, 14) | 0, at: t }); this.on.onBubbles(x / W);
    }
    for (const c of this.columns) while (c.n && t > c.at) { c.n--; c.at += rnd(0.05, 0.28); this.bubbles.push({ x: c.x + rnd(-4, 4), y: c.y, r: rnd(0.8, 3.1), p: rnd(0, 7), v: rnd(44, 66) }); }
    this.columns = this.columns.filter(c => c.n);
    for (const b of this.bubbles) { b.y -= (b.v + b.r * 7) * dt; b.x += Math.sin(t * 5 + b.p) * dt * 11; b.r += dt * 0.08; }
    this.bubbles = this.bubbles.filter(b => b.y > -8);
  }
  draw() {
    const { g, W, H } = this, [L, R] = getBanks(); g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    for (const a of this.actors) if (!a.front) a.draw(g);
    g.drawImage(R, W - R.width, H - R.height); g.drawImage(L, 0, H - L.height);
    for (const a of this.actors) if (a.front) a.draw(g);
    for (const b of this.bubbles) {
      g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fillStyle = 'rgba(90,150,190,.28)'; g.fill(); g.lineWidth = 0.8; g.strokeStyle = 'rgba(170,220,240,.75)'; g.stroke();
      g.fillStyle = '#fff'; g.fillRect(b.x - b.r * 0.5, b.y - b.r * 0.5, 1, 1);
    }
    quantize(g, W, H, this.depth);
  }
}
