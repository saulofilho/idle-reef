// The visitors. Every one is sculpted facing right, from curves and noise.
import { Plate, blob, noise, fbm, cells, clamp, step, mix, makeCanvas, rng } from './sculpt.js';

const fill = pts => g => { blob(g, pts); g.fill(); };
const slim = ([x, y]) => [x, 53 + (y - 53) * 0.82];
const tint = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const near = (v, c, w) => Math.exp(-(((v - c) / w) ** 2));
const el = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
const disc = (x, y, r) => g => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };

function eye(P, x, y, r, ring) {
  P.part({ draw: disc(x, y, r), R: r, soft: 0.3, ambient: 0.6, color: () => ring });
  P.part({ draw: disc(x + r * 0.08, y, r * 0.64), R: r, soft: 0.3, ambient: 0.5, gloss: 0.5, color: () => [8, 8, 12] });
  P.part({ draw: disc(x - r * 0.2, y - r * 0.26, r * 0.2), R: 9, soft: 0, ambient: 1, color: () => [240, 246, 255] });
}
// fin: thin, ridged by rays fanning out of (ox, oy)
function fin(P, pts, ox, oy, a, b, rays = 40, alpha = 1) {
  P.part({
    draw: fill(pts), R: 3, soft: 0.5, ambient: 0.5, alpha,
    bump: (x, y) => 0.8 * Math.sin(Math.atan2(y - oy, x - ox) * rays),
    color: (x, y, d) => tint(mix(b, a, step(0, 5, d)), 0.86 + 0.16 * Math.sin(Math.atan2(y - oy, x - ox) * rays))
  });
}

function blotch() { // yellow butterflyfish with a blue patch
  const P = new Plate(140, 104, 3), Y = [250, 208, 28];
  fin(P, [[6, 40], [2, 52], [6, 64], [20, 58], [22, 46]], 30, 52, [240, 214, 90], [90, 80, 40], 34, 0.9);
  P.part({
    draw: fill([[20, 47], [28, 28], [50, 10], [78, 8], [100, 20], [118, 38], [134, 53], [135, 57], [120, 66], [102, 82], [80, 94], [52, 94], [30, 78], [20, 58]].map(slim)),
    R: 30, soft: 2.5, ambient: 0.36, gloss: 0.18,
    bump: (x, y) => 0.35 * Math.sin((y + (x - 70) ** 2 * 0.002) * 1.9) + 0.4 * noise(x, y),
    color: (x, y, d) => {
      const yy = y + (x - 70) ** 2 * 0.0022;
      let c = mix(Y, [214, 150, 14], step(0.35, 1, Math.sin(yy * 1.9)) * 0.7);
      c = mix([255, 226, 84], c, step(0, 5, d));
      const e = el(x, y, 64, 38, 24, 10.5) + noise(x * 0.2, y * 0.2) * 0.35;
      c = mix(c, mix([44, 110, 214], [120, 176, 240], noise(x * 0.5, yy * 0.9)), 1 - step(0.75, 1.15, e));
      const bar = Math.abs(x - 110 - (y - 48) * 0.1);
      c = mix(c, [140, 190, 240], 1 - step(5, 6.4, bar)); c = mix(c, [10, 10, 16], 1 - step(3.6, 4.8, bar));
      return mix(c, [12, 12, 14], 1 - step(0.7, 1.1, el(x, y, 27, 52, 5, 12)));
    }
  });
  eye(P, 110, 45, 4.6, [250, 226, 110]);
  return { body: P.toCanvas(5), fin: pectoral([255, 226, 110], 26), at: [90, 58] };
}

function chevron() { // white butterflyfish, chevrons, burnt-orange stern
  const P = new Plate(140, 104, 3);
  fin(P, [[4, 38], [8, 52], [4, 66], [22, 59], [24, 45]], 34, 52, [240, 120, 20], [255, 214, 120], 34, 0.95);
  P.part({
    draw: fill([[20, 46], [22, 24], [44, 9], [76, 11], [100, 25], [118, 42], [135, 55], [134, 59], [119, 66], [100, 80], [76, 92], [44, 94], [24, 80], [20, 59]].map(slim)),
    R: 28, soft: 2.5, ambient: 0.4, gloss: 0.18, bump: (x, y) => 0.4 * noise(x, y),
    color: (x, y, d) => {
      const v = x + Math.abs(y - 52) * 0.62;
      let c = mix([250, 246, 232], [54, 38, 36], step(0.45, 0.9, Math.sin(v * 0.72)) * step(44, 58, v) * 0.85);
      c = mix(mix([246, 130, 18], [120, 34, 8], step(28, 50, v)), c, step(48, 62, v));
      c = mix([255, 220, 150], c, step(0.5, 3, d));
      const bar = Math.abs(x - 111 - (y - 50) * 0.06); return mix(c, [16, 10, 12], 1 - step(3.8, 5.2, bar));
    }
  });
  eye(P, 111, 48, 4.6, [240, 232, 214]);
  return { body: P.toCanvas(5), fin: pectoral([250, 236, 210], 24), at: [92, 60] };
}

function trigger() { // queen of the reef, blue streamers
  const P = new Plate(190, 140, 3), B = [34, 74, 214];
  fin(P, [[2, 40], [20, 56], [34, 62], [48, 66], [48, 78], [32, 82], [16, 94], [0, 116], [12, 92], [18, 74]], 62, 72, B, [90, 150, 255], 44);
  fin(P, [[108, 34], [88, 34], [66, 20], [44, 0], [54, 26], [52, 54], [70, 62]], 120, 70, [28, 50, 180], [70, 140, 250], 50);
  fin(P, [[104, 108], [84, 112], [62, 124], [42, 140], [50, 116], [52, 90], [72, 84]], 120, 70, [28, 50, 180], [70, 140, 250], 50);
  P.part({
    draw: fill([[46, 66], [62, 52], [88, 36], [118, 28], [142, 40], [162, 62], [182, 84], [184, 90], [180, 96], [160, 106], [130, 114], [98, 110], [66, 92], [46, 80]]),
    R: 34, soft: 3, ambient: 0.32, gloss: 0.22,
    bump: (x, y) => 0.9 * Math.abs(Math.sin((x + y) * 0.62)) * Math.abs(Math.sin((x - y) * 0.62)) + 0.4 * noise(x, y),
    color: (x, y) => {
      let c = mix(B, [92, 112, 150], step(60, 110, x));
      c = mix(c, [44, 60, 110], step(0.6, 1, Math.sin((x * 0.5 - y) * 0.9)) * step(70, 50, y) * 0.8);
      const low = step(-6, 14, (y - 74) + (x - 112) * 0.34 + fbm(x * 0.1, y * 0.1) * 8 - 4) * step(76, 112, x);
      c = mix(c, [244, 216, 128], low);
      const sweep = (o) => y - (84 + o) - ((x - 148) ** 2) * -0.0009 + (x - 148) * -0.06 + 9 * near(x, 124, 14) * -0.9;
      if (x > 112) for (const [o, w] of [[-8, 2.7], [6, 1.7]]) c = mix(c, [36, 128, 226], near(sweep(o), 0, w) * step(180, 172, x));
      c = mix(c, [150, 200, 250], near(Math.hypot(x - 141, y - 57), 13, 1.5) * 0.9);
      return mix(c, [240, 240, 250], step(178, 182, x) * 0.7);
    }
  });
  eye(P, 141, 57, 6, [226, 200, 120]);
  return { body: P.toCanvas(5), fin: pectoral([200, 206, 200], 28), at: [116, 76] };
}

function anthias() { // one of a shoal
  const P = new Plate(56, 28, 4);
  fin(P, [[1, 2], [10, 11], [16, 14], [10, 17], [1, 26], [6, 14]], 20, 14, [250, 120, 60], [255, 200, 120], 20);
  P.part({
    draw: fill([[12, 12], [20, 6], [32, 3], [44, 8], [53, 15], [44, 21], [30, 24], [20, 20], [12, 16]]), R: 9, soft: 1.5, ambient: 0.4, gloss: 0.25,
    color: (x, y) => mix(mix([255, 122, 40], [214, 60, 160], step(9, 20, y)), [255, 186, 90], step(34, 50, x) * 0.6)
  });
  eye(P, 45, 12.5, 2.4, [250, 230, 250]);
  return { body: P.toCanvas(4) };
}

function seahorse() {
  const P = new Plate(92, 180, 3), C = [240, 164, 34];
  fin(P, [[30, 80], [14, 82], [8, 94], [14, 108], [32, 106]], 50, 94, [240, 200, 120], [255, 240, 200], 46, 0.85);
  P.part({
    draw: g => { // body as a chain of discs along a curve: neck, belly, curling tail
      const pts = [];
      for (let t = 0; t <= 1; t += 0.004) {
        let x, y, r;
        if (t < 0.62) { const u = t / 0.62; x = 50 - 13 * Math.sin(u * 3.0) + 6 * u; y = 32 + u * 98; r = 9 + 10 * near(u, 0.55, 0.3) - 5.5 * step(0.75, 1, u); }
        else { const u = (t - 0.62) / 0.38, a = 2.7 - u * 8.2, q = 17 * (1 - u * 0.72); x = 72 + Math.cos(a) * q * 1.05; y = 137 + Math.sin(a) * q * -1 + 8 + (1 - u) * -7; r = 5.6 - u * 3.8; }
        pts.push([x, y, r]);
      }
      for (const [x, y, r] of pts) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      blob(g, [[38, 30], [42, 14], [54, 10], [64, 18], [70, 27], [87, 31], [88, 38], [70, 38], [60, 44], [46, 46]]); g.fill();
      for (const [x, y] of [[44, 5], [50, 2], [56, 5], [38, 11]]) { g.lineWidth = 3; g.beginPath(); g.moveTo(50, 17); g.lineTo(x, y); g.stroke(); }
    },
    R: 13, soft: 1.5, ambient: 0.32, gloss: 0.14,
    bump: (x, y) => y > 44 ? 1.5 * Math.sin(y * 1.05) + 0.9 * Math.sin(x * 0.7) : 0.6 * noise(x * 0.6, y * 0.6),
    color: (x, y) => tint(mix(C, [150, 76, 14], step(0.2, 1, y > 44 ? Math.sin(y * 1.05 + 1) : noise(x * 0.3, y * 0.3)) * 0.55), 0.8 + 0.4 * fbm(x * 0.3, y * 0.3))
  });
  eye(P, 59, 24, 3.6, [255, 232, 170]);
  return { body: P.toCanvas(5) };
}

function ray() { // seen from a little above, tail behind
  const P = new Plate(260, 130, 2), S = (x, y) => cells(x * 0.13, y * 0.15);
  P.part({ draw: g => { g.lineWidth = 3.4; g.beginPath(); g.moveTo(130, 68); g.quadraticCurveTo(70, 72, 4, 62); g.stroke(); blob(g, [[34, 66], [28, 58], [18, 60], [22, 66]]); g.fill(); }, R: 2, ambient: 0.35, color: (x, y) => mix([120, 86, 56], [220, 190, 140], step(0.55, 0.8, noise(x * 0.2, y))) });
  P.part({
    draw: fill([[118, 66], [124, 38], [150, 12], [186, 6], [222, 22], [246, 50], [252, 66], [244, 84], [218, 108], [182, 120], [146, 114], [122, 94]]),
    R: 46, soft: 3, ambient: 0.32, gloss: 0.08,
    bump: (x, y) => 0.7 * noise(x * 0.5, y * 0.5) + 10 * near(Math.hypot((x - 206) / 1.8, y - 64), 0, 15),
    color: (x, y, d) => mix(mix([92, 60, 36], [186, 142, 92], step(0.2, 0.62, S(x, y) + noise(x * 0.4, y * 0.4) * 0.2)), [226, 196, 150], (1 - step(0, 4, d)) * 0.7)
  });
  eye(P, 226, 54, 3.6, [236, 214, 150]); eye(P, 227, 76, 3.6, [236, 214, 150]);
  return { body: P.toCanvas(6) };
}

function dolphin() {
  const P = new Plate(340, 130, 2), col = (x, y) => {
    const b = y - 66 - 9 * Math.sin((x - 60) * 0.017);
    return tint(mix(mix([84, 98, 118], [144, 156, 172], step(-12, 6, b)), [226, 230, 234], step(8, 24, b)), 0.94 + 0.1 * noise(x * 0.2, y * 0.2));
  };
  P.part({ draw: fill([[164, 40], [150, 22], [128, 8], [134, 26], [128, 46]]), R: 6, ambient: 0.3, color: () => [84, 96, 114] });
  P.part({ draw: fill([[40, 66], [22, 52], [2, 44], [10, 60], [6, 84], [24, 76]]), R: 6, ambient: 0.3, color: () => [92, 104, 122] });
  P.part({ draw: fill([[24, 63], [60, 54], [110, 42], [170, 34], [230, 36], [272, 44], [294, 58], [322, 68], [330, 74], [318, 80], [290, 84], [256, 96], [200, 102], [140, 94], [80, 78], [26, 71]]), R: 34, soft: 4, ambient: 0.24, gloss: 0.3, color: col });
  P.part({ draw: g => { g.lineWidth = 1.2; g.beginPath(); g.moveTo(328, 74); g.quadraticCurveTo(300, 78, 280, 70); g.stroke(); }, R: 1, ambient: 1, color: () => [48, 56, 70] });
  P.part({ draw: fill([[238, 88], [226, 108], [204, 126], [208, 108], [216, 88]]), R: 6, ambient: 0.3, shadow: 3, color: () => [98, 110, 128] });
  eye(P, 270, 64, 3, [60, 66, 78]);
  return { body: P.toCanvas(4) };
}

const scute = (x, y) => { // big plates of a shell
  let a = 9, b = 9; for (const [i, j] of [[52, 40], [80, 30], [108, 30], [134, 42], [40, 56], [66, 56], [94, 54], [122, 57], [146, 58]]) { const d = Math.hypot(x - i, (y - j) * 1.2) / 14; if (d < a) { b = a; a = d; } else if (d < b) b = d; }
  return b - a;
};
function turtle() {
  const skin = (x, y) => mix([50, 46, 34], [196, 180, 120], 1 - step(0.18, 0.5, 0.75 - cells(x * 0.2, y * 0.2)));
  const flip = (w, h, pts) => { const F = new Plate(w, h, 2); F.part({ draw: fill(pts), R: 7, soft: 1, ambient: 0.32, color: (x, y, d) => mix([220, 206, 150], skin(x, y), step(0, 2.4, d)) }); return F.toCanvas(5); };
  const P = new Plate(210, 100, 2);
  P.part({ draw: fill([[146, 58], [166, 44], [184, 38], [200, 46], [206, 56], [198, 64], [180, 68], [160, 74]]), R: 13, soft: 1.5, ambient: 0.3, color: (x, y, d) => mix([216, 200, 140], skin(x, y), step(0, 2, d)) });
  P.part({ draw: fill([[18, 66], [60, 78], [120, 78], [158, 66], [120, 66], [60, 64]]), R: 8, ambient: 0.3, color: () => [214, 196, 134] });
  P.part({
    draw: fill([[14, 64], [32, 42], [62, 22], [98, 15], [132, 24], [156, 44], [164, 60], [140, 70], [90, 74], [42, 72]]), R: 34, soft: 2.5, ambient: 0.24, gloss: 0.3, shadow: 3,
    bump: (x, y) => 2.2 * step(0, 0.2, scute(x, y)),
    color: (x, y, d) => { const s = scute(x, y); return mix([226, 196, 116], mix([120, 62, 22], [66, 38, 20], step(0.35, 0.7, noise(x * 0.22, y * 0.3) * 0.6 + s * 0.3)), step(0.03, 0.16, s) * step(0, 4, d)); }
  });
  eye(P, 190, 48, 3, [40, 36, 26]);
  return { body: P.toCanvas(5), fore: flip(40, 86, [[10, 4], [28, 6], [34, 30], [24, 62], [8, 84], [10, 54], [6, 26]]), hind: flip(30, 40, [[8, 4], [22, 6], [24, 22], [10, 38], [6, 20]]) };
}

function jelly() {
  const P = new Plate(110, 80, 2);
  P.part({
    draw: g => { g.beginPath(); g.moveTo(4, 62); g.bezierCurveTo(2, -16, 108, -16, 106, 62); for (let i = 0; i < 8; i++) g.quadraticCurveTo(106 - i * 12.75 - 6.4, 76, 106 - (i + 1) * 12.75, 62); g.fill(); }, R: 30, soft: 3, ambient: 0.5, gloss: 0.5,
    bump: (x, y) => 0.8 * Math.sin(Math.atan2(y - 90, x - 55) * 34),
    color: (x, y, d) => { const v = 0.5 + 0.5 * Math.sin(Math.atan2(y - 90, x - 55) * 34), rim = 1 - step(0, 9, d); return [...mix([150, 120, 230], [250, 190, 236], clamp(rim * 0.8 + v * 0.3)), 0.3 + 0.5 * rim + 0.16 * v]; }
  });
  return { body: P.toCanvas(3) };
}

function whale() {
  const P = new Plate(900, 300, 1), deep = (x, y) => clamp(1.1 - Math.abs(x - 640) / 720);
  const top = [[60, 118], [160, 112], [280, 92], [420, 66], [560, 54], [690, 62], [790, 88], [858, 124]], bot = [[872, 142], [846, 174], [780, 214], [680, 240], [560, 240], [420, 208], [280, 164], [160, 136], [60, 130]];
  P.part({ draw: fill([[74, 124], [44, 104], [6, 76], [18, 112], [10, 150], [2, 184], [44, 148]]), R: 12, ambient: 0.2, color: (x, y) => tint([64, 92, 128], 0.7 + 0.4 * noise(x * 0.1, y * 0.1)) });
  P.part({ draw: fill([[330, 88], [304, 62], [284, 58], [282, 98]]), R: 8, ambient: 0.2, color: () => [52, 78, 112] });
  P.part({
    draw: fill([...top, ...bot]), R: 96, soft: 7, ambient: 0.16, gloss: 0.06,
    bump: (x, y) => { const g = y - (158 + 18 * near(x, 700, 60)); return 1.25 * Math.sin((y - (x - 700) * 0.05) * 0.8) * step(0, 16, g) * step(450, 580, x) + 3 * noise(x * 0.06, y * 0.08) + 0.7 * noise(x * 0.5, y * 0.5); },
    color: (x, y) => {
      const jaw = 146 + (x - 872) * -0.02 + 26 * near(x, 700, 70);
      let c = mix([40, 66, 100], [84, 118, 152], fbm(x * 0.02, y * 0.03));
      c = mix(c, [206, 214, 212], step(jaw - 4, jaw + 26, y) * step(420, 600, x) * 0.85);
      c = mix(c, [150, 178, 194], step(0.56, 0.74, fbm(x * 0.13, y * 0.15, 3)) * 0.5);
      const m = near(y, 146 - (x - 872) * -0.02 + 18 * near(x, 700, 60), 2.4) * step(690, 710, x);
      return tint(mix(c, [10, 16, 26], m * 0.8), 0.35 + 0.75 * deep(x, y));
    }
  });
  P.part({ draw: fill([[600, 196], [560, 214], [500, 262], [452, 298], [530, 282], [610, 244], [644, 212]]), R: 14, soft: 2, ambient: 0.2, shadow: 9, bump: (x, y) => 2 * noise(x * 0.12, y * 0.12), color: (x, y, d) => mix([214, 222, 220], [58, 86, 120], step(1, 14, d + noise(x * 0.1, y * 0.1) * 6)) });
  eye(P, 704, 153, 6, [120, 140, 156]);
  return { body: P.toCanvas(6) };
}

function pectoral(c, s) {
  const P = new Plate(s + 4, s + 4, 3);
  fin(P, [[s, 4], [s - 4, s * 0.5], [s * 0.5, s * 0.85], [3, s * 0.8], [4, s * 0.4], [s * 0.5, 4]], s, 4, c, tint(c, 0.7), 22, 0.72);
  return P.toCanvas(3);
}

// at: seconds of stillness before the first visit
export const SPECIES = [
  { id: 'blotch', name: 'Blue-blotch butterflyfish', at: 2, make: blotch, note: 'Always the first to come back.' },
  { id: 'chevron', name: 'Chevron butterflyfish', at: 14, make: chevron, note: 'Usually late, never in a hurry.' },
  { id: 'trigger', name: 'Queen triggerfish', at: 30, make: trigger, note: 'Looks annoyed. Is not.' },
  { id: 'anthias', name: 'Shoal of anthias', at: 50, make: anthias, note: 'Eighteen opinions, one direction.' },
  { id: 'seahorse', name: 'Seahorse', at: 75, make: seahorse, note: 'Better at doing nothing than you.' },
  { id: 'ray', name: 'Spotted ray', at: 110, make: ray, note: 'Flies.' },
  { id: 'jelly', name: 'Moon jelly', at: 160, make: jelly, note: 'No brain, no deadlines.' },
  { id: 'dolphin', name: 'Dolphin', at: 230, make: dolphin, note: 'Came to check on you.' },
  { id: 'turtle', name: 'Sea turtle', at: 330, make: turtle, note: 'Has been idle for a hundred years.' },
  { id: 'whale', name: 'The whale', at: 600, make: whale, note: 'Ten minutes. You did it. You did nothing.' }
];

const cache = {};
export const sprites = id => cache[id] ||= SPECIES.find(s => s.id === id).make();

// a still portrait for the logbook
export function portrait(id, w, h, seen) {
  const c = makeCanvas(w, h), s = sprites(id), g = c.g, b = s.body, H = b.height + (id === 'jelly' ? 60 : id === 'turtle' ? 40 : 0);
  const k = Math.min((w - 10) / b.width, (h - 8) / H, 1);
  g.translate(w / 2 - b.width * k / 2, h / 2 - H * k / 2); g.scale(k, k); g.imageSmoothingQuality = 'high';
  if (id === 'turtle') g.drawImage(s.hind, 28, 58);
  if (id === 'jelly') tentacles(g, 0, 1);
  g.drawImage(b, 0, 0);
  if (id === 'turtle') g.drawImage(s.fore, 122, 54);
  if (!seen) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#1b2430'; g.fillRect(0, 0, w, h); }
  return c;
}

export function tentacles(g, t, a) {
  for (let i = 0; i < 15; i++) {
    const long = i % 3 === 0, L = long ? 34 : 60, x0 = 10 + i * 6.4; g.beginPath(); g.moveTo(x0, 64);
    for (let k = 1; k <= 12; k++) { const u = k / 12; g.lineTo(x0 + (55 - x0) * u * 0.25 + Math.sin(t * 1.3 - u * 5 + i) * 7 * u, 64 + L * u); }
    g.lineWidth = long ? 3 : 1; g.strokeStyle = long ? `rgba(236,196,240,${0.4 * a})` : `rgba(178,160,240,${0.55 * a})`; g.stroke();
  }
}
