// The night's sound (PLAN.md phase 8, BACKLOG A5): wind, water, a church bell per town and the bike's freewheel, all made here
// with the Web Audio API, no files. One bus carries it all; it sits low on the map and the title, full on a ride, and drops to a
// quarter while a Dutch line plays (voiceTalking), so the voice is never under the night. save.settings.ambience 0 mutes it
// (the help screen's Night sounds button). It never draws Math.random (its noise and its bell times come from a generator of
// its own) and makes no three.js object, so seeded rides are unchanged. loop() calls ambTick every frame.
import { audioCtx } from './audio.js?v=49';
import { clamp } from './engine.js?v=49';
import { persist, S, SAVE } from './state.js?v=49';
import { townId } from './furniture.js?v=49';
import { voiceTalking } from './speech.js?v=49';

// per town: how much water is heard (canals, rivers, the sea), the bell's pitch in Hz and how many strokes it gives
const TOWN_SOUND = {
  alblasserdam: { water: 0.6, bell: 262, strokes: 2 }, kinderdijk: { water: 0.9, bell: 233, strokes: 3 }, gouda: { water: 0.6, bell: 196, strokes: 4 },
  zeeland: { water: 1, bell: 294, strokes: 1 }, utrecht: { water: 0.6, bell: 147, strokes: 3 }, denhaag: { water: 0.4, bell: 220, strokes: 2 },
  rotterdam: { water: 0.8, bell: 175, strokes: 2 }, urk: { water: 1, bell: 311, strokes: 3 }, texel: { water: 0.9, bell: 277, strokes: 1 },
  groningen: { water: 0.5, bell: 165, strokes: 4 }, maastricht: { water: 0.6, bell: 185, strokes: 3 }, nijmegen: { water: 0.7, bell: 208, strokes: 2 },
  amsterdam: { water: 0.9, bell: 156, strokes: 4 },
};
// the levels, as gains: the whole bus, and each layer inside it. Measured in Chrome (qa, NRamb): on a ride the night is about
// 34 dB under full scale (rms), some 12 dB under a voice line (about -22 dB rms over a whole file), and 12 dB lower again while one plays
const LEVEL = { ride: 0.14, quiet: 0.06, duck: 0.25, wind: 0.5, water: 0.22, bell: 0.16, tick: 0.09 };

const on = () => (SAVE.settings.ambience == null ? 1 : SAVE.settings.ambience) !== 0;
function setAmbience(v) { SAVE.settings.ambience = v ? 1 : 0; persist(); }

// a small generator of its own (mulberry32): the game's Math.random is seeded in the qa rides and must not move
function gen(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rnd = gen(0x4e7);

// noise, white or brown (white summed and leaked: the low rumble wind is made of)
function noise(c, secs, brown) {
  const n = Math.floor(c.sampleRate * secs), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  let last = 0;
  for (let i = 0; i < n; i++) { const w = rnd() * 2 - 1; if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
  const fade = Math.min(n >> 1, 2000);   // the loop's seam, faded
  for (let i = 0; i < fade; i++) { const k = i / fade; d[i] *= k; d[n - 1 - i] *= k; }
  return b;
}
function lfo(c, hz, depth, target) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = hz; g.gain.value = depth; o.connect(g).connect(target); o.start(); return o; }

let A = null;   // the graph, built once the audio context exists (the first key or tap)
function build() {
  const c = audioCtx, bus = c.createGain(); bus.gain.value = 0; bus.connect(c.destination);
  // wind: brown noise through a low-pass that a slow wave sweeps, its level breathing with a slower one (gusts)
  const wind = c.createBufferSource(); wind.buffer = noise(c, 6, true); wind.loop = true;
  const wlp = c.createBiquadFilter(); wlp.type = 'lowpass'; wlp.frequency.value = 520; wlp.Q.value = 0.8;
  const wg = c.createGain(); wg.gain.value = LEVEL.wind;
  wind.connect(wlp).connect(wg).connect(bus);
  lfo(c, 0.071, 300, wlp.frequency); lfo(c, 0.029, LEVEL.wind * 0.45, wg.gain);
  // water: white noise through a band-pass, lapping: its level shaken by two waves that never line up
  const water = c.createBufferSource(); water.buffer = noise(c, 5, false); water.loop = true;
  const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 720; bp.Q.value = 1.1;
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1600;
  const lap = c.createGain(); lap.gain.value = 0.55; lfo(c, 0.43, 0.25, lap.gain); lfo(c, 0.17, 0.2, lap.gain);
  const wa = c.createGain(); wa.gain.value = 0;
  water.connect(bp).connect(lp).connect(lap).connect(wa).connect(bus);
  // the bell and the freewheel go through their own gains, far off (a low-pass) and close by
  const far = c.createBiquadFilter(); far.type = 'lowpass'; far.frequency.value = 2400; const bell = c.createGain(); bell.gain.value = LEVEL.bell; far.connect(bell).connect(bus);
  const tk = c.createGain(); tk.gain.value = 0; tk.connect(bus);
  // one freewheel click: a short burst of noise, high-passed
  const cn = Math.floor(c.sampleRate * 0.012), click = c.createBuffer(1, cn, c.sampleRate), cd = click.getChannelData(0);
  for (let i = 0; i < cn; i++) cd[i] = (rnd() * 2 - 1) * Math.pow(1 - i / cn, 4);
  const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3000; hp.connect(tk);
  wind.start(); water.start();
  A = { bus, wa, far, tk, hp, click, level: -1, waterAt: -1, nextBell: 9, tickAt: 0, tickK: -1 };
  window.NRamb = A;   // qa: the bus, to measure the level against a voice line
}
// one stroke of a church bell: the partials of a bell (hum, prime, minor third, fifth, octave and up), each dying at its own pace
const PARTIALS = [[0.5, 0.5, 4.2], [1, 0.9, 3.2], [1.19, 0.5, 2.4], [1.5, 0.35, 2], [2, 0.45, 1.6], [2.52, 0.2, 1.1], [2.67, 0.18, 1], [3.01, 0.12, 0.8]];
function stroke(f0, t) {
  const c = audioCtx;
  for (const [r, v, d] of PARTIALS) {
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.value = f0 * r; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * 0.25, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(A.far); o.start(t); o.stop(t + d + 0.05);
  }
}
function toll(town) { const s = TOWN_SOUND[town] || TOWN_SOUND.alblasserdam, t = audioCtx.currentTime + 0.05; for (let i = 0; i < s.strokes; i++) stroke(s.bell, t + i * 1.9); }

const riding = () => S.mode === 'ride' || S.mode === 'intro' || S.mode === 'dying';
// every frame: the bus level (off, quiet, full, ducked under a voice), the town's water, the bell's clock and the freewheel
function ambTick(dt) {
  const c = audioCtx; if (!c) return;
  if (!A) build();
  const now = c.currentTime, ride = riding();
  const want = !on() || document.hidden ? 0 : (ride ? LEVEL.ride : LEVEL.quiet) * (voiceTalking() ? LEVEL.duck : 1);
  if (want !== A.level) { A.bus.gain.setTargetAtTime(want, now, want < A.level ? 0.08 : 0.6); A.level = want; }
  const w = ride ? (TOWN_SOUND[townId] || TOWN_SOUND.alblasserdam).water * LEVEL.water : 0;
  if (w !== A.waterAt) { A.wa.gain.setTargetAtTime(w, now, 1.2); A.waterAt = w; }
  if (!ride || !want) { if (A.tickK) { A.tk.gain.setTargetAtTime(0, now, 0.1); A.tickK = 0; } return; }
  // the bell: the first one some seconds into the ride, then every half minute to a minute
  if (S.mode === 'ride' && (A.nextBell -= dt) <= 0) { toll(townId); A.nextBell = 30 + rnd() * 30; }
  // the freewheel: clicks as fast as the wheel turns, louder when he stops pedalling (slowing for a fork, the why card)
  const v = S.mode === 'ride' ? S.speed * S.slow * (S.slowMo || 1) : 0, coast = S.slow < 0.75 || S.whyT > 0 || S.jumpT >= 0;
  const k = v < 0.8 ? 0 : coast ? 1 : 0.35;
  if (k !== A.tickK) { A.tk.gain.setTargetAtTime(k * LEVEL.tick, now, 0.15); A.tickK = k; }
  if (!k) { A.tickAt = 0; return; }
  const gap = 1 / clamp(v * 0.9, 3, 16);
  if (A.tickAt < now) A.tickAt = now + 0.02;
  while (A.tickAt < now + 0.12) {   // scheduled a little ahead, so a slow frame does not stutter
    const s = c.createBufferSource(); s.buffer = A.click; s.playbackRate.value = 0.9 + rnd() * 0.25; s.connect(A.hp); s.start(A.tickAt);
    A.tickAt += gap * (0.92 + rnd() * 0.16);
  }
}
// a new ride: the bell starts its count again (the first one 6 to 12 s in)
function ambRide() { if (A) A.nextBell = 6 + rnd() * 6; }

export { ambRide, ambTick, setAmbience, on as ambienceOn, TOWN_SOUND };
