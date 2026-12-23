// Sound, made on the spot from noise and a few tones. Nothing here is needed to play: each cue has words on the page as well.
// room      the compressor and the building, always under everything else
// machines  the relay, the paper feed, the ports, the ferry horn and one soft chime
'use strict';
const SOUND = (() => {
  const KEY = 'decoherence.sound', pref = {master: true, room: true, speech: true, captions: true};
  try { Object.assign(pref, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* the browser keeps nothing, so the defaults stay */ }
  let A = null, out, room, noise;
  const live = () => A && A.state !== 'closed';
  function start() {   // browsers let a page make sound only after somebody has pressed something
    if (live()) { if (A.state === 'suspended') A.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    try { A = new C(); } catch (e) { return; }
    out = A.createGain(); out.gain.value = 0; out.connect(A.destination); room = A.createGain(); room.gain.value = 0; room.connect(out);
    const n = A.sampleRate * 4, b = noise = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < n; i++) { v = v * 0.985 + (Math.random() * 2 - 1) * 0.12; d[i] = v; } for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[n - 4000 + i] * (1 - k); }
    const s = A.createBufferSource(); s.buffer = b; s.loop = true; s.loopEnd = 4 - 4000 / A.sampleRate; const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; const ng = A.createGain(); ng.gain.value = 0.32; s.connect(lp).connect(ng).connect(room); s.start();
    for (const [f, g] of [[49, 0.05], [98.4, 0.022], [147.2, 0.008]]) { const o = A.createOscillator(), k = A.createGain(); o.frequency.value = f; k.gain.value = g; o.connect(k).connect(room); o.start(); }
    const beat = A.createOscillator(), bg = A.createGain(); beat.frequency.value = 1.4; bg.gain.value = 0.10; beat.connect(bg).connect(ng.gain); beat.start();   // the slow pump of the compressor
    apply();
  }
  function apply() { if (!live()) return; const t = A.currentTime; out.gain.setTargetAtTime(pref.master ? 0.55 : 0, t, 0.08); room.gain.setTargetAtTime(pref.room ? 0.5 : 0, t, 0.4); }
  const env = (at, peak, up, down) => { const g = A.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(peak, at + up); g.gain.exponentialRampToValueAtTime(0.0001, at + up + down); g.connect(out); return g; };
  const hiss = (at, len, f, q, peak) => { const s = A.createBufferSource(); s.buffer = noise; s.playbackRate.value = 2.4; const b = A.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(env(at, peak, 0.004, len)); s.start(at, Math.random() * 2, len + 0.1); };
  const tone = (at, f, len, peak, type = 'sine', up = 0.01) => { const o = A.createOscillator(); o.type = type; o.frequency.value = f; o.connect(env(at, peak, up, len)); o.start(at); o.stop(at + len + up + 0.1); };
  const CUE = {
    touch: t => hiss(t, 0.03, 2600, 1.2, 0.9),
    lever: t => { hiss(t, 0.03, 1500, 1.5, 1.8); hiss(t + 0.045, 0.05, 700, 2, 2.2); },
    port: t => tone(t, 392, 0.16, 0.05, 'triangle'),
    relay: t => { hiss(t, 0.02, 2200, 1, 3); hiss(t + 0.03, 0.09, 320, 2.5, 4); tone(t + 0.03, 120, 0.12, 0.16); },
    fill: t => { for (let i = 0; i < 5; i++) hiss(t + i * 0.34, 0.22, 420 + i * 60, 3, 1.0); },
    paper: t => { for (let i = 0; i < 9; i++) hiss(t + i * 0.085, 0.05, 1900 + (i % 3) * 340, 1.4, 1.2); hiss(t + 0.86, 0.12, 2600, 0.8, 1.5); },
    shot: t => { hiss(t, 0.05, 900, 2, 1.8); tone(t + 0.02, 220, 0.2, 0.045, 'triangle'); },
    pencil: t => { for (let i = 0; i < 7; i++) hiss(t + i * 0.31 + Math.random() * 0.06, 0.16, 3400, 2.5, 0.55); },
    chime: t => { tone(t, 659.3, 1.6, 0.085); tone(t, 1318.5, 0.9, 0.022); },
    glow: t => { tone(t, 261.6, 2.4, 0.05, 'sine', 0.5); tone(t + 0.12, 392, 2.4, 0.04, 'sine', 0.6); },
    horn: t => { for (const f of [116.5, 146.8, 174.6]) { tone(t, f, 1.5, 0.10, 'sawtooth', 0.22); } }
  };
  return {
    pref, start, live, ctx: () => A,
    set(k, v) { pref[k] = v; try { localStorage.setItem(KEY, JSON.stringify(pref)); } catch (e) { /* kept for this visit only */ } start(); apply(); },
    cue(n) { if (live() && A.state === 'running' && pref.master && pref.room && CUE[n]) CUE[n](A.currentTime + 0.01); },
    // nothing of the last crew may still be sounding when the next one sits down
    hush() { if (live()) { const t = A.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(0, t); out.gain.setTargetAtTime(pref.master ? 0.55 : 0, t + 0.3, 0.2); } }
  };
})();
