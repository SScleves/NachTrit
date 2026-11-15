// @ts-check
// Moves and hazards (PLAN.md phase 7, BACKLOG A3), the pure half: the jump and the duck, what each obstacle needs to be
// cleared, what the up key means where, how often each thing turns up at a tier, how a stretch of road is laid out, and the
// planner's rule that keeps the reading windows clear. The game imports this (src/plan.js, src/loop.js, src/input.js,
// src/hazards.js); the unit tests import it in Node (qa/test/moves.test.mjs). No window, no THREE, no Math.random.
//
// One "up" with two meanings (PLAN.md phase 7, the default Santi did not override): inside a fork's reading window (its gate is
// armed and not yet answered) or while the why card is up, up is the go key; everywhere else it jumps. Down, S and a swipe
// down duck, everywhere. The planner never puts a jump or duck obstacle, a car, a power-up or a stretch's wisps inside a
// reading window or the guard before one, so a press that means go never meets an obstacle and a press that means jump
// never lands in a fork.
//
// Where the new things stand. The filler between two deliveries is short (one or two slots of the old obstacles and wisps,
// and the next fork's reading window reaches back into its end), so a move gets a stretch of road of its own, put in at the
// start of the filler, right after the last delivery's forks: a jump or duck obstacle with a row of wisps after it, a car
// in one lane, or a power-up. Everything there is drawn from a generator of the moves' own (rng below) and built inside
// ownDraws (src/payoff.js), so they take none of the game's Math.random draws. Until the first stretch a ride is the same
// draw for draw; after it the road differs a little, because update() also draws (the bend, his glances) and the stretches
// change when the planner runs between those draws.

// ---------- the moves ----------
/** the jump: how long he is off the ground (s) and how high the wheels go at the top (m) */
export const JUMP = { dur: 0.62, h: 0.95 };
/** the duck: how long he stays down (s), how long going down and coming up take (s) */
export const DUCK = { dur: 0.8, in: 0.1, out: 0.15 };
/** wheel height t seconds into a jump (0 outside it) @param {number} t */
export const jumpY = t => { if (!(t >= 0) || t > JUMP.dur) return 0; const u = t / JUMP.dur; return 4 * JUMP.h * u * (1 - u); };
/** how far down he is t seconds into a duck, 0 to 1 @param {number} t */
export const duckK = t => {
  if (!(t >= 0) || t > DUCK.dur) return 0;
  if (t < DUCK.in) return t / DUCK.in;
  if (t > DUCK.dur - DUCK.out) return (DUCK.dur - t) / DUCK.out;
  return 1;
};
/** the wheel height a jump needs to clear each thing (m): the low barrier, a fence in a lane, a puddle */
export const NEED = { hurdle: 0.4, fence: 0.78, puddle: 0.05 };
/** how far down he must be to pass under the bar */
export const DUCK_NEED = 0.7;
/**
 * what happens as the bike crosses a thing: 'jumped' or 'ducked' (cleared), 'hit', or '' (the thing does not care)
 * @param {string} kind hurdle, bar, fence, puddle (others: '') @param {number} jumpT s into the jump (-1 none) @param {number} duckT s into the duck (-1 none)
 */
export function crossing(kind, jumpT, duckT) {
  const y = jumpY(jumpT);
  if (kind === 'bar') return duckK(duckT) >= DUCK_NEED && y < 0.25 ? 'ducked' : 'hit';   // a jump into the bar is a hit too
  if (kind === 'hurdle' || kind === 'fence' || kind === 'puddle') return y >= NEED[kind] ? 'jumped' : kind === 'hurdle' ? 'hit' : '';
  return '';
}
/** seconds after a press in which crossing a thing of this kind clears it: [from, to] @param {string} kind */
export function clearWindow(kind) {
  if (kind === 'bar') { const a = DUCK.in * DUCK_NEED, b = DUCK.dur - DUCK.out * DUCK_NEED; return [a, b]; }
  const need = NEED[kind] || 0, q = Math.sqrt(Math.max(0, 1 - need / JUMP.h)) / 2;   // 4h u(1-u) = need
  return [(0.5 - q) * JUMP.dur, (0.5 + q) * JUMP.dur];
}
/**
 * what the up key means now: 'go' inside a fork's reading window or under the why card, 'jump' everywhere else
 * @param {boolean} whyUp the why card is up @param {boolean} gateUp a gate is armed and not answered
 */
export const upMeaning = (whyUp, gateUp) => whyUp || gateUp ? 'go' : 'jump';

// ---------- how often, by tier ----------
// Spawn rates scale with tier; the language load does not (every fork keeps its reading budget, PLAN.md rule of 11 Nov).
// move: the share of fillers that get a jump or duck stretch; bar: the share of those that are bars (tier 1 only jumps);
// car: the share that get a car (tier 5 and up, BACKLOG A3); power: the share that get a power-up.
const MOVE_RATE = [0, 0.25, 0.32, 0.38, 0.42, 0.45, 0.47, 0.49, 0.5, 0.52, 0.53, 0.54, 0.55, 0.56];
/** @param {number} tier 1 to 13 (endless rides as 6) @param {string} [obstacles] the level's obstacles knob: 'none' turns it all off */
export function rates(tier, obstacles) {
  const t = Math.max(1, Math.min(13, Math.round(tier) || 1));
  if (obstacles === 'none') return { move: 0, bar: 0, car: 0, power: 0 };
  return { move: MOVE_RATE[t], bar: t <= 1 ? 0 : t === 2 ? 0.3 : 0.5, car: t < 5 ? 0 : Math.min(0.2, 0.1 + 0.02 * (t - 5)), power: Math.min(0.16, 0.1 + 0.005 * (t - 1)) };
}
/** the power-ups a road can carry, in the order they are drawn */
export const POWERS = ['tulip', 'clogs', 'coffee', 'flag'];
/**
 * what this filler's stretch holds: 'hurdle', 'bar', 'car', a power-up id, or '' (no stretch)
 * @param {{ move: number, bar: number, car: number, power: number }} r @param {() => number} rand
 */
export function pickStretch(r, rand) {
  const u = rand();
  if (u < r.car) return 'car';
  if (u < r.car + r.move) return rand() < r.bar ? 'bar' : 'hurdle';
  if (u < r.car + r.move + r.power) return POWERS[Math.min(POWERS.length - 1, Math.floor(rand() * POWERS.length))];
  return '';
}

// ---------- a stretch of road ----------
/**
 * the stretch for one thing, in metres from its start: its length, where the thing stands, the wisps after it (offsets),
 * and for a car the metres it may drive toward the bike (it parks at the stretch's start + 3 at the latest)
 * @param {string} kind @param {number} base the level's base speed, m/s
 */
export function stretchOf(kind, base) {
  // the next delivery's reading window reaches back toward the stretch's end at speed (its gate arms up to 2.5 s of road before
  // the signs, and the guard adds a second): the pieces sit near the start, with a second of empty road after them. The lamp
  // holds on a stretch and its metres do not bring the dawn nearer (src/loop.js, src/state.js), and a stretch has no wisps of its
  // own: the lamp's balance (HANDOVER.md section 6) stays what it was, and only a hit (6) or a power-up changes it
  if (kind === 'hurdle' || kind === 'bar') { const at = Math.round(8 + 0.25 * base); return { len: Math.round(12 + base), at, wisps: [], drive: 0 }; }
  if (kind === 'car') return { len: Math.round(26 + 0.6 * base), at: 22, wisps: [], drive: 19 };   // it drives back toward the forks behind, never toward those ahead
  return { len: 12, at: 7, wisps: [], drive: 0 };   // a power-up
}
/**
 * the pieces of one stretch on the road, starting at d0: each with what it is, where it stands, its lane (null: across the
 * road) and the span of road it can take up (a car: from where it parks to where it starts). Lanes come from rand.
 * @param {string} kind @param {number} base @param {number} d0 @param {() => number} rand @param {number} lanes
 * @returns {{ len: number, pieces: Array<{ what: string, kind: string, d: number, lane: number | null, from: number, to: number, stopAt?: number }> }}
 */
export function stretchPieces(kind, base, d0, rand, lanes) {
  const sp = stretchOf(kind, base), lane = Math.min(lanes - 1, Math.floor(rand() * lanes)), pieces = [];
  const put = (what, k, d, ln, back = 1, stopAt) => pieces.push(Object.assign({ what, kind: k, d, lane: ln, from: (stopAt != null ? stopAt : d) - back, to: d + back }, stopAt != null ? { stopAt } : {}));
  if (kind === 'hurdle' || kind === 'bar') { put('move', kind, d0 + sp.at, null); for (const w of sp.wisps) put('wisp', 'wisp', d0 + w, lane, 0.5); }
  else if (kind === 'car') { put('car', 'car', d0 + sp.at, lane, CAR.half, d0 + sp.at - sp.drive); }
  else put('power', kind, d0 + sp.at, lane, 0.5);
  return { len: sp.len, pieces };
}
/** a car: how far ahead of the bike it starts to drive (m) and how fast (m/s, against the road) */
export const CAR = { wake: 48, speed: 7, half: 2.1 };
/** a seeded generator for the moves (mulberry32), so a ride's stretches come from its own numbers @param {number} seed */
export function rng(seed) {
  let a = (seed >>> 0) || 1;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
/** a ride's seed: the level and the save's ride counter (the same ride in qa, a new road for a player every ride) @param {number} level @param {number} ride */
export const rideSeed = (level, ride) => (Math.imul((level | 0) + 1, 0x9E3779B1) ^ Math.imul((ride | 0) + 7, 0x85EBCA77)) >>> 0;

// ---------- the planner's rule: the reading windows stay clear ----------
/** the guard before a window: one second of the level's speed, or the writing tail (30 m) before a written fork @param {number} base @param {boolean} written */
export const guardOf = (base, written) => Math.max(base * 1, written ? 30 : 0);
/**
 * a fork's reading window on the road, with its guard: from where its gate arms (armD before it) less the guard, to just past it
 * @param {{ d: number, armD: number }} gate @param {number} guard
 * @returns {[number, number]}
 */
export const windowOf = (gate, guard) => [gate.d - gate.armD - guard, gate.d + 1];
/**
 * may a thing that spans [from, to] on the road stand here? Not if it touches any window
 * @param {number} from @param {number} to @param {Array<[number, number]>} wins
 */
export const clearOf = (from, to, wins) => wins.every(([a, b]) => to < a || from > b);
