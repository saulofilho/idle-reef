// The computer around the reef: it waits for you to stop.
import { World } from './world.js';
import { SPECIES, portrait } from './fauna.js';
import { sound } from './sound.js';

const $ = s => document.querySelector(s), KEY = 'idle-reef.v1';
const mmss = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`;
const save = Object.assign({ wait: 1, depth: '16', sound: true, seen: {}, best: 0 }, (() => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } })());
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private window: the log lasts one visit */ } };

// ---- windows
let z = 10;
function front(w) { document.querySelectorAll('.win').forEach(o => o.classList.toggle('top', o === w)); w.style.zIndex = ++z; }
function place(w, dx = 0, dy = 0) { w.style.left = Math.max(4, (innerWidth - w.offsetWidth) / 2 + dx) + 'px'; w.style.top = Math.max(4, (innerHeight - 32 - w.offsetHeight) / 2 + dy) + 'px'; }
function open(id) { const w = $('#' + id), was = w.hidden; w.hidden = false; if (id === 'log') fillLog(); if (was) place(w, id === 'log' ? 30 : id === 'readme' ? -30 : 0, id === 'log' ? 14 : 0); front(w); return w; }
function close(w) { w.hidden = true; const rest = [...document.querySelectorAll('.win:not([hidden])')].sort((a, b) => b.style.zIndex - a.style.zIndex)[0]; if (rest) front(rest); }
document.querySelectorAll('.win').forEach(w => {
  w.addEventListener('pointerdown', () => front(w));
  w.querySelectorAll('[data-close]').forEach(b => b.onclick = () => close(w));
  const h = w.querySelector('header');
  h.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return; const x = e.clientX - w.offsetLeft, y = e.clientY - w.offsetTop; h.setPointerCapture(e.pointerId);
    h.onpointermove = m => { w.style.left = Math.min(innerWidth - 60, Math.max(60 - w.offsetWidth, m.clientX - x)) + 'px'; w.style.top = Math.min(innerHeight - 60, Math.max(0, m.clientY - y)) + 'px'; };
    h.onpointerup = h.onpointercancel = () => { h.onpointermove = null; };
  });
});
document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => open(b.dataset.open));

function fillLog() {
  $('#list').replaceChildren(...SPECIES.map(s => {
    const n = save.seen[s.id] || 0, a = document.createElement('article'), d = document.createElement('div'), h = document.createElement('h2'), p = document.createElement('p');
    a.className = n ? '' : 'no'; h.textContent = n ? s.name : 'Not met yet';
    p.textContent = n ? `${s.note} Seen ${n} ${n === 1 ? 'time' : 'times'}.` : s.at < 60 ? `Needs ${s.at} seconds of nothing.` : `Needs ${mmss(s.at)} minutes of nothing.`;
    d.append(h, p); a.append(portrait(s.id, 264, 144, n), d); return a;
  }));
  $('#count').textContent = `${SPECIES.filter(s => save.seen[s.id]).length} of ${SPECIES.length} visitors`;
  $('#best').textContent = `Longest nothing: ${mmss(save.best)}`;
}

// ---- the two reefs: the small one in the dialog and the real one
const mini = new World($('#mini')), here = new Set();
const sea = new World($('#sea'), {
  onSeen: id => { save.seen[id] = (save.seen[id] || 0) + 1; here.add(id); store(); },
  onBubbles: x => sound.bubbles(x), onWhale: () => sound.song()
});
let running = false, grace = 0, still = 0, lock = null, from = null;

function fit() { // 480 lines, as wide as the screen asks; the black hides the seams
  const r = innerWidth / innerHeight; if (r >= 1.25) sea.size(Math.min(1160, 480 * r), 480); else sea.size(600, 600 / r);
}
function start(full) {
  if (running) return; running = true; fit(); sea.reset(); here.clear(); grace = 1.6; from = null; $('#gone').hidden = true; $('#saver').hidden = false;
  document.activeElement?.blur(); sea.draw(); sound.start();
  if (full) document.documentElement.requestFullscreen?.().catch(() => {});
  navigator.wakeLock?.request('screen').then(l => { if (running) lock = l; else l.release(); }).catch(() => {});
}
function stop(why) {
  if (!running) return; running = false; still = 0; const t = sea.idle; $('#saver').hidden = true; sound.stop(); lock?.release(); lock = null;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  if (t > save.best) save.best = t; store(); if (!$('#log').hidden) fillLog();
  const next = SPECIES.find(s => !sea.met.has(s.id)), n = here.size;
  const who = n ? `${n} ${n === 1 ? 'visitor' : 'visitors'} came by.` : 'Nobody had come yet.';
  const left = next && Math.max(1, Math.ceil(next.at - t));
  const miss = !next ? 'You have met everyone. You may go back to work now, or not.' : `Someone was ${left < 60 ? `${left} ${left === 1 ? 'second' : 'seconds'}` : `${mmss(left)} minutes`} away.`;
  $('#gone-text').textContent = `${why} after ${mmss(t)} of nothing, and the reef is gone.\n\n${who} ${miss}`;
  open('gone'); $('#again').focus({ preventScroll: true });
}

// ---- anything you do counts as doing something
function touched(why) { still = 0; if (running && grace <= 0) stop(why); }
addEventListener('pointermove', e => {
  if (!running) { still = 0; return; }
  if (grace > 0 || !from) { from = [e.clientX, e.clientY]; return; }
  if (Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 6) touched('You moved the mouse');
}, true);
addEventListener('pointerdown', e => { if (running) e.preventDefault(); touched(e.pointerType === 'touch' ? 'You touched the screen' : 'You clicked'); }, true);
addEventListener('wheel', () => touched('You turned the wheel'), { capture: true, passive: true });
addEventListener('keydown', e => {
  if (running) { e.preventDefault(); if (!e.repeat) touched('You pressed a key'); return; }
  still = 0; if (e.key === 'Escape') { const w = $('.win.top:not([hidden])'); if (w) close(w); }
}, true);
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && running && grace <= 0) stop('You left the full screen'); });
addEventListener('resize', () => { if (running) fit(); document.querySelectorAll('.win:not([hidden])').forEach(w => { if (w.offsetLeft > innerWidth - 60 || w.offsetTop > innerHeight - 60) place(w); }); });

$('#preview').onclick = $('#again').onclick = $('#stop').onclick = () => start(true);
$('#wait').value = save.wait; $('#depth').value = save.depth; $('#sound').checked = save.sound;
const apply = () => { save.wait = Math.min(60, Math.max(1, +$('#wait').value || 1)); save.depth = $('#depth').value; save.sound = $('#sound').checked; sea.depth = mini.depth = save.depth; sound.on = save.sound; store(); };
$('#wait').oninput = $('#depth').onchange = $('#sound').onchange = apply; $('#wait').onblur = () => { $('#wait').value = save.wait; }; apply();

// ---- 30 frames a second was plenty
let last = performance.now(), acc = 0, tick = 0;
function frame(now) {
  requestAnimationFrame(frame); acc += now - last; last = now; if (acc < 32) return;
  const dt = Math.min(0.1, acc / 1000); acc = 0;
  if (running) { grace -= dt; sea.update(dt); sea.draw(); return; }
  still += dt; if (still >= save.wait * 60) return start(false);
  if (++tick % 2 === 0 && !$('#display').hidden) { mini.update(dt * 2); if (mini.idle > 45) mini.idle = 31; mini.draw(); }
  if (tick % 8 === 0) {
    $('#clock').textContent = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    $('#still').textContent = still < 3 ? '' : `Nothing for ${mmss(still)}. The reef comes at ${save.wait}:00.`;
  }
}
$('#display').hidden = true; open('display'); requestAnimationFrame(frame);
window.reef = { sea, mini, start, stop, skip: s => { sea.idle += s; } };
