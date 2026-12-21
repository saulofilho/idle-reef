// Sound: a very quiet sea, bubbles, and one long song.
let ac, out, hum;
export const sound = {
  on: true,
  start() {
    if (!this.on) return;
    if (!ac) {
      ac = new AudioContext(); out = ac.createGain(); out.connect(ac.destination);
      const n = ac.createBuffer(1, ac.sampleRate * 6, ac.sampleRate), d = n.getChannelData(0); let v = 0;
      for (let i = 0; i < d.length; i++) { v = v * 0.985 + (Math.random() * 2 - 1) * 0.06; d[i] = v * Math.min(1, i / 9e3, (d.length - i) / 9e3); }
      hum = ac.createBufferSource(); hum.buffer = n; hum.loop = true; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 210;
      const g = ac.createGain(); g.gain.value = 0.5; hum.connect(f).connect(g).connect(out); hum.start();
    }
    ac.resume(); const t = ac.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(0.5, t + 2);
  },
  stop() { if (ac) { const t = ac.currentTime; out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0, t, 0.04); setTimeout(() => { if (out.gain.value < 0.01) ac.suspend(); }, 500); } },
  tone(at, f0, f1, len, vol, pan) {
    const o = ac.createOscillator(), g = ac.createGain(), p = ac.createStereoPanner(); p.pan.value = pan;
    o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + len);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + len * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g).connect(p).connect(out); o.start(at); o.stop(at + len + 0.05);
  },
  bubbles(x = 0.5) {
    if (!this.on || ac?.state !== 'running') return; let t = ac.currentTime + 0.05;
    for (let i = 0; i < 9; i++) { const f = 260 + Math.random() * 520; this.tone(t, f, f * (1.6 + Math.random()), 0.05 + Math.random() * 0.07, 0.05 + Math.random() * 0.07, x * 1.6 - 0.8); t += 0.05 + Math.random() * 0.22; }
  },
  song() {
    if (!this.on || ac?.state !== 'running') return; let t = ac.currentTime + 3;
    for (const [a, b, l] of [[92, 138, 3.2], [140, 88, 2.6], [180, 260, 1.8], [240, 104, 3.6], [84, 126, 4], [130, 62, 4.6]]) {
      this.tone(t, a, b, l, 0.2, 0); this.tone(t + 0.02, a * 2.01, b * 2, l, 0.05, 0.3); this.tone(t + 0.7, a, b * 0.99, l, 0.06, -0.5); this.tone(t + 1.5, a, b * 1.01, l, 0.03, 0.5); t += l + 1 + Math.random() * 1.4;
    }
  }
};
