// Companion sounds, synthesised live with the Web Audio API (no audio files).
// Lifted from the Vasu-Devs portfolio's interface sound design: crisp band-passed
// noise clicks and tiny high resonances, no bass, a short room and a compressor.
//
// Browsers only allow audio after a user gesture, so the engine wakes on the first
// click, tap or key press. The very first entrance on page load is therefore silent.

const MASTER_LEVEL = 0.7;
const MAX_VOICES = 16;

function buildImpulse(context, seconds = 0.9) {
  const rate = context.sampleRate;
  const length = Math.floor(rate * seconds);
  const impulse = context.createBuffer(2, length, rate);
  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);
    let smooth = 0;
    for (let i = 0; i < length; i++) {
      smooth = smooth * 0.85 + (Math.random() * 2 - 1) * 0.15;
      data[i] = smooth * (1 - i / length) ** 3.2;
    }
  }
  return impulse;
}

export function createSound({ enabled = true, signal } = {}) {
  let ctx = null, bus = null, voices = 0, noiseBuffer = null, on = enabled;

  function wake() {
    if (!on) return null;
    if (!ctx) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return null;
      ctx = new Context({ latencyHint: 'interactive' });
      const master = ctx.createGain();
      master.gain.value = MASTER_LEVEL;
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -20;
      compressor.knee.value = 12;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.2;
      const reverb = ctx.createConvolver();
      reverb.buffer = buildImpulse(ctx);
      const reverbSend = ctx.createGain();
      reverbSend.gain.value = 0.14;
      reverbSend.connect(reverb).connect(master);
      const input = ctx.createGain();
      input.connect(master);
      const lowCut = ctx.createBiquadFilter();
      lowCut.type = 'highpass';
      lowCut.frequency.value = 320;
      lowCut.Q.value = 0.9;
      const air = ctx.createBiquadFilter();
      air.type = 'highshelf';
      air.frequency.value = 5000;
      air.gain.value = 2.5;
      master.connect(lowCut).connect(air).connect(compressor).connect(ctx.destination);
      bus = { input, reverbSend };
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  const live = () => on && ctx && ctx.state === 'running' && voices < MAX_VOICES;

  function output(pan, wet) {
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;
    panner.connect(bus.input);
    if (wet > 0) {
      const send = ctx.createGain();
      send.gain.value = wet;
      panner.connect(send).connect(bus.reverbSend);
    }
    return panner;
  }

  function track(node, stopAt) {
    voices++;
    node.onended = () => { voices = Math.max(0, voices - 1); };
    node.stop(stopAt);
  }

  function noise({ at = 0, duration = 0.12, from = 1200, to = from, q = 1.2, type = 'bandpass', gain = 0.05, pan = 0, wet = 0.15, attack = 0.006 }) {
    if (!noiseBuffer) {
      noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const start = ctx.currentTime + at;
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, to), start + duration);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(gain, start + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter).connect(env).connect(output(pan, wet));
    source.start(start, Math.random() * 0.5);
    track(source, start + duration + 0.05);
  }

  const vary = (value, amount = 0.06) => value * (1 + (Math.random() * 2 - 1) * amount);
  const click = ({ at = 0, freq = 4200, q = 1.6, duration = 0.007, gain = 0.06, pan = 0, wet = 0.02 } = {}) =>
    noise({ at, duration: vary(duration, 0.1), from: vary(freq), q, type: 'bandpass', gain: vary(gain, 0.1), pan, wet, attack: 0.0006 });
  const paper = ({ at = 0, duration = 0.14, from = 2000, to = 4500, gain = 0.028, pan = 0, attack = 0.03, wet = 0.04 } = {}) =>
    noise({ at, duration, from: vary(from, 0.1), to: vary(to, 0.1), type: 'bandpass', q: 0.8, gain, pan, wet, attack });

  const panAt = x => Math.max(-0.55, Math.min(0.55, (x / Math.max(1, innerWidth) - 0.5) * 1.1));

  const sounds = {
    // A katana guard clicking free of the sheath (picker buttons).
    shing(x = innerWidth / 2) {
      const pan = panAt(x);
      click({ freq: 7400, q: 9, duration: 0.018, gain: 0.04, pan });
      click({ at: 0.01, freq: 4800, q: 6, duration: 0.012, gain: 0.025, pan });
    },
    // Hovering the picker.
    hover(x = innerWidth / 2) {
      click({ freq: 7600, q: 8, duration: 0.01, gain: 0.02, pan: panAt(x) });
    },
    // A fast, bright blade swish, then a crisp double clash-ring, pitched per character.
    slash(character = '') {
      const seed = [...character].reduce((n, c) => n + c.charCodeAt(0), 0);
      const ring = 5200 + (seed % 7) * 260;
      const pan = ((seed % 5) - 2) * 0.12;
      paper({ duration: 0.09, from: 2600, to: 8000, gain: 0.05, pan: pan - 0.2, attack: 0.012 });
      click({ at: 0.07, freq: ring, q: 12, duration: 0.05, gain: 0.05, pan });
      click({ at: 0.085, freq: ring * 1.34, q: 14, duration: 0.04, gain: 0.03, pan: pan + 0.15 });
      click({ at: 0.07, freq: 8200, q: 1.5, duration: 0.004, gain: 0.05, pan });
    },
    // Entrance: a quick flash-step, two taps and a swish.
    arrive() {
      click({ freq: 5600, q: 3, duration: 0.004, gain: 0.03 });
      click({ at: 0.05, freq: 6200, q: 3, duration: 0.004, gain: 0.025 });
      paper({ at: 0.06, duration: 0.1, from: 2400, to: 6000, gain: 0.025, attack: 0.02 });
    },
  };

  const opts = { capture: true, passive: true, signal };
  addEventListener('pointerdown', wake, opts);
  addEventListener('keydown', wake, opts);
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else if (on) ctx.resume().catch(() => {});
  }, { signal });

  return {
    play(name, ...args) {
      if (!live()) return;
      if (window.__animeCompanionSoundLog) window.__animeCompanionSoundLog.push(name); // test hook
      try { sounds[name](...args); } catch { /* a closed context must never break the page */ }
    },
    get enabled() { return on; },
    setEnabled(value) { on = !!value; if (on) wake(); else ctx?.suspend().catch(() => {}); },
    destroy() { ctx?.close().catch(() => {}); ctx = null; },
  };
}
