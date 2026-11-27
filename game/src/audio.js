// audio.js — WebAudio synth SFX only. No audio files, no network.
export function makeAudio() {
  const ctx = { ac: null, muted: false, master: null };
  function ensure() {
    if (ctx.ac) return ctx.ac;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx.ac = new AC();
      ctx.master = ctx.ac.createGain();
      ctx.master.gain.value = 0.25;
      ctx.master.connect(ctx.ac.destination);
    } catch (e) { ctx.ac = null; }
    return ctx.ac;
  }
  function tone(freq, dur, type, vol, slideTo) {
    if (ctx.muted) return;
    const ac = ensure(); if (!ac) return;
    const t0 = ac.currentTime;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol || 0.2, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(ctx.master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise(dur, vol, lowpass) {
    if (ctx.muted) return;
    const ac = ensure(); if (!ac) return;
    const t0 = ac.currentTime, len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource(); src.buffer = buf;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lowpass || 1200;
    const g = ac.createGain(); g.gain.value = vol || 0.2;
    src.connect(f); f.connect(g); g.connect(ctx.master); src.start(t0);
  }
  const sfx = {
    jump() { tone(280, 0.12, 'square', 0.16, 560); },
    land() { noise(0.07, 0.12, 500); },
    corn() { tone(880, 0.07, 'sine', 0.2); tone(1320, 0.09, 'sine', 0.15); },
    nearMiss() { tone(1200, 0.1, 'sawtooth', 0.1, 1800); },
    hit() { noise(0.18, 0.3, 900); tone(160, 0.2, 'sawtooth', 0.22, 60); },
    dash() { noise(0.12, 0.15, 2400); },
    hide() { tone(420, 0.15, 'sine', 0.12, 300); },
    caught() { tone(220, 0.5, 'sawtooth', 0.25, 55); },
    escaped() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'sine', 0.2), i * 110)); },
    click() { tone(660, 0.05, 'square', 0.12); },
  };
  return { ctx, ensure, tone, noise, sfx, toggleMute() { ctx.muted = !ctx.muted; return ctx.muted; } };
}
