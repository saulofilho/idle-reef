// The reef: two banks of coral, sculpted once when the page opens.
import { Plate, blob, rng, noise, fbm, cells, clamp, step, mix } from './sculpt.js';

// rough outline: a polyline whose edge is broken up by noise
function rough(g, pts, amp, freq, seed) {
  g.beginPath();
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], n = Math.max(2, Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.5 | 0);
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / L, ny = -(q[0] - p[0]) / L;
    for (let k = 0; k < n; k++) {
      const x = p[0] + (q[0] - p[0]) * k / n, y = p[1] + (q[1] - p[1]) * k / n;
      const o = (fbm(x * freq + seed, y * freq, 4) - 0.45) * amp * 2;
      g.lineTo(x + nx * o, y + ny * o);
    }
  });
  g.closePath(); g.fill();
}

function branch(g, r, x, y, ang, len, wid, depth, spread = 0.55, up = 0.1) {
  if (depth < 0 || len < 2) return;
  const n = 4; g.lineWidth = wid; g.beginPath(); g.moveTo(x, y);
  for (let i = 0; i < n; i++) {
    ang += (r() - 0.5) * 0.35; ang += (-Math.PI / 2 - ang) * up;
    x += Math.cos(ang) * len / n; y += Math.sin(ang) * len / n; g.lineTo(x, y);
  }
  g.stroke();
  const k = r() < 0.3 ? 3 : 2;
  for (let i = 0; i < k; i++) branch(g, r, x, y, ang + (i - (k - 1) / 2) * spread * 2 * (0.7 + r() * 0.6), len * (0.68 + r() * 0.25), wid * 0.74, depth - 1, spread, up);
}

// a feather: a bent spine with short barbs
function plume(g, r, x, y, ang, len, wid = 0.9) {
  let a = ang; const bend = (r() - 0.5) * 0.09;
  for (let i = 0; i < len; i += 1.8) {
    const t = i / len, b = (1 - t * 0.75) * len * 0.26; a += bend;
    x += Math.cos(a) * 1.8; y += Math.sin(a) * 1.8; g.lineWidth = wid;
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.cos(a + s * 0.9) * b * 0.6, y + Math.sin(a + s * 0.9) * b * 0.6, x + Math.cos(a + s * 0.5) * b, y + Math.sin(a + s * 0.5) * b); g.stroke();
    }
  }
}

const speck = (x, y, f) => 0.72 + 0.56 * fbm(x * f, y * f, 3);
const tint = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

function fan(P, r, pts, seed, dark = 1) {
  P.part({
    R: 5, soft: 1, ambient: 0.5,
    draw: g => rough(g, pts, 17, 0.11, seed),
    bump: (x, y) => 2.2 * Math.abs(noise(x * 0.35 + seed, y * 0.13) - 0.5) + noise(x * 0.9, y * 0.9),
    color: (x, y, d) => {
      const v = Math.abs(noise(x * 0.42 + seed, y * 0.16 + 4) - 0.5) * 2, e = 1 - step(0, 9, d);
      const deep = 1 - 0.62 * step(3, 26, d) * step(0.2, 0.7, fbm(x * 0.04 + seed, y * 0.04, 3) + 0.15);
      return tint(mix([14, 44, 122], [84, 160, 232], clamp(e * 0.7 + (0.45 - v) * 0.9)), dark * deep * speck(x, y, 0.6) * clamp(1.25 - x / 210, 0.3, 1));
    }
  });
}

function rock(P, pts, seed, fall) {
  P.part({
    R: 34, soft: 3, ambient: 0.22, draw: g => rough(g, pts, 10, 0.09, seed),
    bump: (x, y) => 9 * fbm(x * 0.07 + seed, y * 0.07, 5) + 2.5 * cells(x * 0.22, y * 0.22),
    color: (x, y) => {
      const n = fbm(x * 0.05 + seed, y * 0.05 + 3, 4), m = fbm(x * 0.13 + 40, y * 0.13 + seed, 3);
      let c = mix([92, 74, 58], [120, 112, 84], step(0.35, 0.65, n));
      c = mix(c, [150, 66, 52], step(0.58, 0.72, m) * 0.8); c = mix(c, [70, 88, 120], step(0.6, 0.75, 1 - m) * 0.7);
      return tint(c, speck(x, y, 0.45) * fall(x, y));
    }
  });
}

function brain(P, cx, cy, rx, ry, a, b, seed, scale = 0.16) {
  const groove = (x, y) => { const w = fbm(x * 0.05 + seed, y * 0.05, 3) * 9; return Math.sin((x * 0.8 + y * 0.5) * scale * 5 + w * 2.2) * Math.sin((y - x * 0.3) * scale * 2 + w * 1.7); };
  P.part({
    R: Math.min(rx, ry), soft: 2, ambient: 0.24, shadow: 6,
    draw: g => rough(g, Array.from({ length: 28 }, (_, i) => { const t = i / 28 * Math.PI * 2; return [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry * (Math.sin(t) > 0 ? 0.85 : 1)]; }), 4, 0.1, seed),
    bump: (x, y) => 1.5 * Math.abs(groove(x, y)) + 0.8 * noise(x, y),
    color: (x, y) => tint(mix(a, b, step(0.05, 0.4, Math.abs(groove(x, y)))), speck(x, y, 0.5))
  });
}

function pitted(P, cx, cy, rx, ry, base, seed) {
  P.part({
    R: Math.min(rx, ry), soft: 3, ambient: 0.24, shadow: 7,
    draw: g => rough(g, [[cx - rx, cy], [cx - rx * 0.8, cy - ry * 0.8], [cx - rx * 0.2, cy - ry], [cx + rx * 0.5, cy - ry * 0.85], [cx + rx, cy - ry * 0.2], [cx + rx * 0.85, cy + ry * 0.7], [cx + rx * 0.1, cy + ry], [cx - rx * 0.7, cy + ry * 0.75]], 6, 0.05, seed),
    bump: (x, y) => 2.4 * step(0.1, 0.42, cells(x * 0.27, y * 0.27)) - 9 * Math.exp(-(((x - cx) / rx / 0.4) ** 2 + ((y - cy + ry * 0.55) / ry / 0.35) ** 2)),
    color: (x, y) => tint(base, speck(x, y, 0.3) * (0.4 + 0.6 * step(0.08, 0.3, cells(x * 0.27, y * 0.27))))
  });
}

function tube(P, x, y, w, h, lean, base, seed) {
  const tx = x + lean, ty = y - h, ew = w * 0.54, eh = w * 0.27;
  P.part({
    R: w * 0.55, soft: 1.5, ambient: 0.26, shadow: 4,
    draw: g => { blob(g, [[x - w * 0.42, y], [x - w * 0.5 + lean * 0.5, y - h * 0.5], [tx - ew, ty], [tx, ty - eh], [tx + ew, ty], [x + w * 0.52 + lean * 0.5, y - h * 0.5], [x + w * 0.46, y]]); g.fill(); },
    bump: (a, b) => 2.4 * fbm(a * 0.3 + seed, b * 0.14, 3) + 0.9 * noise(a * 1.1, b * 1.1),
    color: (a, b) => tint(base, speck(a + seed, b, 0.35) * (0.72 + 0.35 * step(y, ty, b)))
  });
  P.part({ // the mouth: rim, then the dark inside
    R: 2, ambient: 0.5, draw: g => { g.beginPath(); g.ellipse(tx, ty, ew * 0.95, eh, lean * 0.01, 0, 7); g.fill(); },
    color: (a, b, d) => tint(base, d < 1.7 ? 1.25 : clamp(0.55 - (b - ty + eh) / (eh * 3.4), 0.08, 0.5))
  });
}

function cup(P, x, y, w, h, lean, seed) {
  const base = [168, 58, 30], tx = x + lean, ty = y - h;
  P.part({
    R: w * 0.5, soft: 2, ambient: 0.2, shadow: 7,
    draw: g => rough(g, [[x - w * 0.3, y], [x - w * 0.4 + lean * 0.4, y - h * 0.45], [tx - w * 0.55, ty], [tx - w * 0.2, ty - w * 0.2], [tx + w * 0.25, ty - w * 0.2], [tx + w * 0.55, ty + 2], [x + w * 0.44 + lean * 0.4, y - h * 0.45], [x + w * 0.36, y]], 4, 0.1, seed),
    bump: (a, b) => 5 * Math.abs(noise((a - lean * (y - b) / h) * 0.24 + seed, b * 0.05) - 0.5) + 2 * fbm(a * 0.4, b * 0.3, 3),
    color: (a, b) => tint(base, speck(a, b + seed, 0.35))
  });
  P.part({
    R: 3, ambient: 0.45, draw: g => rough(g, Array.from({ length: 20 }, (_, i) => { const t = -i / 20 * Math.PI * 2; return [tx + Math.cos(t) * w * 0.5, ty + 1 + Math.sin(t) * w * 0.2 + Math.cos(t) * 2]; }), 3, 0.14, seed + 3),
    color: (a, b, d) => d < 1.6 ? [236, 164, 108] : tint([150, 48, 26], clamp(0.25 + (b - ty + w * 0.2) / (w * 0.42), 0.15, 0.95) * speck(a, b, 0.4))
  });
}

function spiky(P, r, cx, cy, rad, col, tip) {
  for (let l = 0; l < 3; l++) P.part({
    R: 1.2, soft: 0, ambient: 0.4, shadow: l ? 1.5 : 4,
    draw: g => { for (let i = 0; i < 62 - l * 14; i++) { const a = r() * Math.PI * 2, q = rad * (1 - l * 0.26) * (0.7 + r() * 0.3); g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(cx + Math.cos(a + 0.2) * q * 0.6, cy + Math.sin(a + 0.2) * q * 0.6, cx + Math.cos(a) * q, cy + Math.sin(a) * q * 0.9); g.stroke(); } },
    color: (x, y) => { const q = Math.hypot(x - cx, y - cy) / rad; return mix(col, tip, step(0.5, 1, q + l * 0.2)); }
  });
}

function softTree(P, r, x, y, size, col, hi) {
  const buds = [];
  const grow = (X, Y, a, l, d) => {
    X += Math.cos(a) * l; Y += Math.sin(a) * l;
    if (d < 3) for (let i = 0; i < 7; i++) buds.push([X + (r() - 0.5) * l * 1.7, Y + (r() - 0.5) * l * 1.7, 1.3 + r() * 2.3]);
    if (d) for (let i = 0; i < 3; i++) grow(X, Y, a + (i - 1) * 0.72 + (r() - 0.5) * 0.4, l * 0.72, d - 1);
  };
  grow(x, y, -Math.PI / 2 - 0.1, size * 0.36, 4);
  for (let k = 0; k < 4; k++) P.part({
    R: 2.4, soft: 0.5, ambient: 0.3, shadow: 2,
    draw: g => buds.forEach((b, i) => { if (i % 4 === k) { g.beginPath(); g.arc(b[0], b[1], b[2], 0, 7); g.fill(); } }),
    color: (a, b) => tint(mix(col, hi, clamp(noise(a * 0.5, b * 0.5) * 0.9 - 0.15 + k * 0.08)), clamp(1.15 - (b - y + size) / size * 0.45, 0.5, 1.15))
  });
}

function crust(P, r, area, n, col, seed) {
  P.part({
    R: 2.6, soft: 0.5, ambient: 0.32, shadow: 2,
    draw: g => { for (let i = 0; i < n; i++) { let x = area[0] + r() * area[2], y = area[1] + r() * area[3], a = r() * 7; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x, y, 1.4 + r() * 2.2, 0, 7); g.fill(); a += (r() - 0.5) * 1.6; x += Math.cos(a) * 2.6; y += Math.sin(a) * 2.6; } } },
    bump: (x, y) => noise(x + seed, y), color: (x, y) => tint(col, speck(x, y, 0.5))
  });
}

export function leftBank() {
  const P = new Plate(340, 330), r = rng(98);
  fan(P, r, [[-9, 170], [-9, 44], [14, 40], [30, 16], [42, 42], [62, 34], [80, 10], [90, 42], [112, 56], [120, 92], [96, 150]], 5);
  fan(P, r, [[92, 160], [104, 92], [122, 70], [134, 92], [152, 104], [170, 122], [180, 150], [196, 170], [204, 206], [216, 236], [218, 272], [170, 290]], 31, 0.62);
  rock(P, [[-20, 126], [30, 122], [82, 108], [126, 122], [158, 158], [186, 206], [204, 262], [216, 350], [-20, 350]], 11, (x, y) => clamp(1.12 - (x - 40) / 175 + (y - 150) / 700, 0.05, 1));
  P.part({ R: 1.4, soft: 0, ambient: 0.5, shadow: 2, draw: g => { for (const [x, a] of [[34, -2.2], [40, -1.75], [45, -1.4], [50, -0.9]]) branch(g, r, x, 128, a, 29, 3, 4, 0.36, 0.14); }, color: (x, y) => tint([206, 204, 216], speck(x, y, 0.4)) });
  crust(P, r, [0, 126, 34, 34], 15, [226, 84, 28], 2);
  pitted(P, 92, 172, 48, 33, [168, 128, 124], 7);
  brain(P, 22, 196, 34, 27, [70, 74, 34], [172, 164, 92], 3);
  for (let k = 0; k < 5; k++) P.part({ R: 1, soft: 0, ambient: 0.42, shadow: 2, draw: g => { for (let i = 0; i < 9; i++) plume(g, r, 26 + r() * 74, 226 + k * 14 + r() * 8, -1.9 + r() * 0.7, 23 + r() * 13); }, color: (x, y) => tint(mix([112, 100, 74], [178, 166, 128], noise(x * 0.2, y * 0.2 + k)), 0.75 + k * 0.08) });
  P.part({ R: 1, soft: 0, ambient: 0.45, shadow: 3, draw: g => { for (let i = 0; i < 12; i++) plume(g, r, 112 + r() * 14, 250 + r() * 10, -2.3 + i * 0.2, 28 + r() * 16); }, color: () => [148, 122, 160] });
  spiky(P, r, 122, 300, 34, [150, 14, 18], [240, 86, 66]);
  cup(P, 140, 334, 62, 78, -12, 2); cup(P, 186, 336, 44, 60, 4, 9);
  spiky(P, r, 160, 322, 22, [140, 12, 24], [236, 70, 70]);
  tube(P, 58, 336, 19, 62, 6, [232, 150, 22], 1); tube(P, 34, 336, 21, 88, 2, [238, 158, 24], 4);
  tube(P, 8, 336, 22, 76, -4, [226, 140, 18], 8); tube(P, 46, 340, 17, 40, 5, [240, 164, 34], 6); tube(P, 20, 342, 18, 38, 0, [242, 166, 36], 12);
  brain(P, 232, 326, 24, 13, [92, 78, 92], [188, 172, 180], 19, 0.3);
  crust(P, r, [204, 318, 56, 10], 13, [168, 52, 44], 6);
  return P.toCanvas();
}

export function rightBank() {
  const P = new Plate(270, 230), r = rng(1998);
  rock(P, [[56, 240], [76, 214], [112, 196], [150, 164], [186, 132], [206, 84], [232, 50], [290, 32], [290, 240]], 51, (x) => clamp(0.3 + (x - 60) / 240, 0.25, 0.95));
  pitted(P, 250, 40, 27, 20, [196, 134, 118], 33);
  P.part({ R: 1.6, soft: 0, ambient: 0.4, shadow: 2, draw: g => { for (let i = 0; i < 5; i++) branch(g, r, 232 + i * 9, 34, -2 + i * 0.22, 9, 3, 2, 0.5, 0.05); }, color: (x, y) => mix([190, 104, 66], [246, 214, 186], step(30, 8, y)) });
  softTree(P, r, 236, 134, 62, [196, 34, 14], [255, 118, 62]);
  softTree(P, r, 204, 142, 34, [178, 30, 24], [248, 104, 70]);
  // green leafy coral, layer over layer
  for (let k = 0; k < 6; k++) P.part({
    R: 3, soft: 0.5, ambient: 0.28, shadow: 4,
    draw: g => { for (let i = 0; i < 7; i++) { const x = 144 + r() * 126, y = Math.max(150, 268 - x * 0.55) + k * 11 + r() * 8, s = 8 + r() * 7; rough(g, Array.from({ length: 9 }, (_, j) => { const t = Math.PI + j / 8 * Math.PI; return [x + Math.cos(t) * s, y + Math.sin(t) * s * 0.8]; }), 5, 0.3, i * 9 + k); } },
    bump: (x, y) => 2 * fbm(x * 0.35, y * 0.35, 3),
    color: (x, y, d) => tint(mix(mix([48, 92, 66], [132, 158, 92], noise(x * 0.09, y * 0.09 + k)), [214, 226, 176], 0.8 - step(0, 2.4, d) * 0.8), speck(x, y, 0.6))
  });
  P.part({ R: 1.5, soft: 0, ambient: 0.35, shadow: 3, draw: g => { for (let i = 0; i < 7; i++) branch(g, r, 158 + i * 10, 228, -2.2 + i * 0.2, 15, 4, 3, 0.45, 0.05); }, color: (x, y) => mix([40, 70, 150], [150, 190, 250], step(214, 180, y)) });
  brain(P, 108, 214, 33, 25, [58, 34, 56], [176, 142, 164], 71, 0.24);
  brain(P, 68, 226, 19, 12, [54, 46, 60], [150, 134, 150], 17, 0.3);
  tube(P, 252, 236, 17, 42, -4, [142, 84, 190], 5); tube(P, 236, 238, 14, 28, -3, [156, 96, 204], 9); tube(P, 266, 238, 15, 56, 0, [132, 76, 182], 2);
  P.part({ // a starfish, asleep on the purple brain coral
    R: 3.6, soft: 0.5, ambient: 0.35, shadow: 3,
    draw: g => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - 1.2, q = i % 2 ? 4 : 14; g.lineTo(186 + Math.cos(a) * q, 158 + Math.sin(a) * q); } g.closePath(); g.lineWidth = 3; g.stroke(); g.fill(); },
    bump: (x, y) => 1.2 * (1 - cells(x * 0.6, y * 0.6)), color: (x, y) => mix([238, 118, 30], [255, 206, 120], 1 - step(0.1, 0.45, cells(x * 0.6, y * 0.6)))
  });
  crust(P, r, [30, 222, 90, 8], 16, [156, 44, 38], 4);
  return P.toCanvas();
}
