// Synthesised WebAudio: zero audio files. A low tide-drone under everything,
// bell-and-ember chimes for cards, thuds for hits. Browsers require a user
// gesture first, so the context wakes on the first click or keypress; M
// mutes. Every call is fire-and-forget and safe before the context exists.

let ctx = null;
let master = null;
export let muted = false;

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function wakeAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    // Tide drone: two detuned sines through a slow breathing gain.
    const droneGain = ctx.createGain(); droneGain.gain.value = 0.035;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lfoDepth = ctx.createGain(); lfoDepth.gain.value = 0.018;
    lfo.connect(lfoDepth); lfoDepth.connect(droneGain.gain); lfo.start();
    for (const freq of [55, 82.4]) {
      const osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = freq;
      osc.connect(droneGain); osc.start();
    }
    droneGain.connect(master);
  } catch { ctx = null; }
}

function tone(freq, dur, type = 'sine', gain = 0.16, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator(); const g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g); g.connect(master);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noise(dur, gain = 0.12, freq = 900, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start(t);
}

export const sfx = {
  click: () => tone(660, 0.07, 'triangle', 0.08),
  draw: () => noise(0.09, 0.05, 2400),
  card: () => { tone(520, 0.12, 'triangle', 0.12, 780); noise(0.06, 0.04, 3000); },
  attack: () => { noise(0.14, 0.16, 1400); tone(180, 0.16, 'square', 0.07, 70); },
  block: () => tone(320, 0.14, 'triangle', 0.12, 240),
  hurt: () => { tone(140, 0.22, 'sawtooth', 0.12, 80); noise(0.12, 0.1, 700); },
  burn: () => noise(0.3, 0.09, 500),
  buff: () => { tone(440, 0.14, 'sine', 0.1); tone(660, 0.18, 'sine', 0.1, null, 0.09); },
  debuff: () => tone(392, 0.2, 'sine', 0.1, 262),
  gold: () => { tone(988, 0.09, 'triangle', 0.1); tone(1319, 0.14, 'triangle', 0.1, null, 0.07); },
  relic: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, null, i * 0.09)),
  potion: () => tone(500, 0.18, 'sine', 0.11, 900),
  death: () => tone(220, 0.5, 'sawtooth', 0.1, 55),
  enemyDie: () => { noise(0.35, 0.14, 600); tone(300, 0.35, 'triangle', 0.1, 60); },
  turn: () => tone(392, 0.1, 'triangle', 0.07),
  victory: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, 'triangle', 0.12, null, i * 0.13)),
  defeat: () => [330, 262, 196, 131].forEach((f, i) => tone(f, 0.45, 'sine', 0.12, null, i * 0.18)),
};
