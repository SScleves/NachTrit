// @ts-check
// The shop's items (PLAN.md phase 5 item 4, approved by Santi on 15 Nov 2026), the pure half: what each one is, what it
// costs, what a ride carries, and the numbers each one changes. The game imports this (src/shop.js, src/loop.js,
// src/flow.js); the unit tests import it in Node. No window, no THREE, no Math.random.
//
// Money. The ride's wallet (S.cents) stays what it was, a per-ride number that feeds the score. What a ride earned goes into
// the save's purse (save.purse, cents) when the end card shows, won or not, and the shop spends the purse.
// Prices follow the fare table (fares.js): a clean ride of 20 deliveries at the furthest town the player has opened, with
// its tips, is one "ride's worth"; each item costs a share of it (k), rounded to 50 cents. A clean ride buys about one
// consumable in any town, and the one-cent Tikkie costs a whole town of eight places.
// Carrying. What the player owns rides with him, at most one of each a ride; an item is spent only when it is used. Phase 7's
// power-ups (BACKLOG A3) join the same bag and the same HUD pill: give them an entry in ITEMS with a state the pill can show.
// Phase 7 did that: the four power-ups are ITEMS with road: true. They are found on the road, never sold (the shop lists
// SHOP_ITEMS). The clogs wait for their moment as the bell does, so they go into save.inv and ride along until a hit uses
// them; the other three work the moment they are picked up, for their seconds, and the pill shows the seconds left.

/** @typedef {{ id: string, nl: string, en: string, k: number, icon: string, once?: boolean, flag?: string, road?: boolean, secs?: number }} Item */
/** @type {Item[]} */
export const ITEMS = [
  { id: 'stroop', nl: 'Een stroopwafel', icon: '🧇', k: 1.0, en: 'When the lamp would go out, he eats it: half a lamp back. Once a ride.' },
  { id: 'bell', nl: 'Een hardere bel', icon: '🔔', k: 0.6, en: 'The next dead one in your lane hears it and steps aside. No hit, no Tikkie.' },
  { id: 'treats', nl: 'Hondenkoekjes', icon: '🦴', k: 0.8, en: 'For one ride the wisps drift toward the dogs: you also catch the ones in the lane beside you.' },
  { id: 'crib', nl: 'Een spiekbriefje', icon: '📝', k: 0.5, en: 'Once a ride, at a fork: H (or tap the bag) shows the rule before you choose. That answer does not count as known.' },
  { id: 'tikkie', nl: 'Het Tikkie van één cent', icon: '📱', k: 8, once: true, flag: 'tikkie', en: 'The one-cent Tikkie from Alblasserdam, still open. Pay it.' },
  // the power-ups (phase 7, BACKLOG A3), found on the road between forks
  { id: 'tulip', nl: 'Een tulp', icon: '🌷', k: 0, road: true, secs: 6, en: 'Slow motion between forks for 6 s. At a fork the fork sets the pace, and the seconds wait.' },
  { id: 'clogs', nl: 'Klompen', icon: '👞', k: 0, road: true, en: 'The next hit costs nothing: no lamp, no Tikkie. Kept in the bag until a hit uses them.' },
  { id: 'coffee', nl: 'Een kop koffie', icon: '☕', k: 0, road: true, secs: 8, en: 'For 8 s the wisps in every lane come to you.' },
  { id: 'flag', nl: 'Een vlaggetje', icon: '🚩', k: 0, road: true, secs: 20, en: 'Double fares for 20 s. Tips stay a euro.' },
];
/** what the shop sells: everything but the road's power-ups */
export const SHOP_ITEMS = ITEMS.filter(i => !i.road);
/** the power-ups that work for a time once picked up (the clogs wait instead) */
export const TIMED = ITEMS.filter(i => i.road && i.secs).map(i => i.id);
/** the items a ride can carry, in the order the bag shows them */
export const CONSUMABLES = ['stroop', 'bell', 'treats', 'crib'];
/** what a ride starts with from the save: the shop's consumables and the clogs (the one power-up that waits) */
export const KEPT = [...CONSUMABLES, 'clogs'];
/** everything the bag pill can show, in its order */
export const BAG = [...KEPT, 'tulip', 'coffee', 'flag'];
/** @param {string} id */
export const itemOf = id => ITEMS.find(i => i.id === id) || null;
/** most of one item a player can own */
export const MAX_OWN = 9;

// ---------- prices ----------
/** a ride's worth at a tier: 20 one-fork deliveries at the tier's fare (fares.js fareFor) and a tip euro every third
 * @param {number} tier @param {(entry: any, tier: number) => number} fareFor */
export const rideWorth = (tier, fareFor) => 20 * fareFor({ w: 'x', nl: 'x' }, tier) + Math.floor(20 / 3) * 100;
/** an item's price in cents at a tier, rounded to 50 cents @param {Item} item @param {number} tier @param {(entry: any, tier: number) => number} fareFor */
export const priceOf = (item, tier, fareFor) => Math.round(item.k * rideWorth(tier, fareFor) / 50) * 50;

/**
 * Buy one: takes the price out of the purse and adds the item (or sets its flag, for the Tikkie). Changes the save in place.
 * @param {{ purse: number, inv: Object<string, number>, flags: Object<string, number> }} save
 * @param {string} id @param {number} price cents
 * @returns {{ ok: boolean, why: string }} why: 'unknown', 'paid' (the Tikkie, already), 'full' (MAX_OWN), 'short' (not enough)
 */
export function buy(save, id, price) {
  const it = itemOf(id); if (!it) return { ok: false, why: 'unknown' };
  if (it.once && it.flag && save.flags[it.flag]) return { ok: false, why: 'paid' };
  if (!it.once && (save.inv[id] || 0) >= MAX_OWN) return { ok: false, why: 'full' };
  if ((save.purse || 0) < price) return { ok: false, why: 'short' };
  save.purse -= price;
  if (it.once && it.flag) save.flags[it.flag] = 1; else save.inv[id] = (save.inv[id] || 0) + 1;
  return { ok: true, why: '' };
}

// ---------- the bag on a ride ----------
// a carried item's state: 0 not carried, 1 ready, 2 spent this ride, 3 working (the dog treats, after their first wisp)
/** what a ride starts with: one of each consumable the player owns @param {Object<string, number>} inv @returns {Object<string, number>} */
export function carryFrom(inv) {
  /** @type {Object<string, number>} */ const c = {};
  for (const id of KEPT) c[id] = (inv[id] || 0) > 0 ? 1 : 0;
  return c;
}
/** anything carried at all (the HUD pill shows only then) @param {Object<string, number>} carry */
export const carrying = carry => BAG.some(id => carry[id] > 0);

// ---------- the power-ups (phase 7) ----------
/** the tulip: the world runs at k of its speed between forks; the coffee: wisps within reach metres ahead, any lane, come in;
 * the flag: fares times k */
export const TULIP = { k: 0.6 }, COFFEE = { reach: 14 }, FLAG = { k: 2 };
/**
 * a power-up picked up: the carry's new state and the seconds it works. A timed one starts (state 3), or runs on longer if it
 * already works; the clogs are ready (state 1) and one more is kept in the save
 * @param {string} id @param {number} state its state now @param {number} left seconds it still works
 * @returns {{ state: number, left: number, keep: boolean }} keep: add one to save.inv
 */
export function pickUp(id, state, left) {
  const it = itemOf(id); if (!it || !it.road) return { state, left, keep: false };
  if (!it.secs) return { state: 1, left: 0, keep: true };
  return { state: 3, left: (state === 3 ? Math.max(0, left) : 0) + it.secs, keep: false };
}
/**
 * every amount a passenger can name while the flag works, in cents, sorted: the voice batch renders each (qa/voice-batch.mjs)
 * and qa/test/moves.test.mjs checks each has a file. It follows the game's own order (src/plan.js planSentence, src/wallet.js
 * settleRide and fareNow, src/flow.js for readings): a fare from fares.js fareFor at any tier and fork count, or a flat fare;
 * halved when the item came back (halfFare); doubled on a trophy ride (fareK 2); a written gap times writeFare floored to 10
 * cents (never a reading); then payCents for each number of wrong forks that still pays; then the flag; and the same plus the
 * euro handed over when the tip line is 'Klopt zo.' (handed)
 * @param {{ fareFor: (e: any, t: number) => number, payCents: (f: number, w: number, n: number) => number, halfFare: (c: number) => number, FLAT: Object<string, number> }} F
 * @param {number} writeFare src/write.js WRITE_FARE @param {number} [flag] the flag's factor; 1 gives the amounts without it
 * @returns {number[]}
 */
export function flagAmounts(F, writeFare, flag = FLAG.k) {
  /** @type {Set<number>} */
  const out = new Set();
  /** @type {Array<{ read?: boolean, look?: boolean, dehet?: boolean, parts?: object[] }>} */
  const entries = [{ read: true }, { look: true }, { dehet: true }];
  for (let n = 1; n <= 12; n++) entries.push({ parts: Array.from({ length: n }, () => ({ o: [] })) });
  for (const e of entries) for (let tier = 1; tier <= 13; tier++) for (const again of [false, true]) for (const k of [1, 2]) for (const written of e.read ? [false] : [false, true]) {
    const forks = e.parts ? e.parts.length : 1;
    let fare = F.fareFor(e, tier); if (again) fare = F.halfFare(fare); fare *= k; if (written) fare = Math.floor(fare * writeFare / 10) * 10;
    for (let wrong = 0; wrong < Math.min(3, forks); wrong++) {
      const pay = e.read ? fare : F.payCents(fare, wrong, forks); if (!(pay > 0)) continue;
      const paid = pay * flag; out.add(paid); out.add(paid + 100);
      if (e.read) break;
    }
  }
  return [...out].sort((a, b) => a - b);
}
/** the seconds a timed power-up runs down by in dt: the tulip waits while a fork is up @param {string} id @param {number} dt @param {boolean} atFork */
export const powerTick = (id, dt, atFork) => id === 'tulip' && atFork ? 0 : dt;
/** a hit the clogs take: the dead, an obstacle, the low barrier, the bar, a car (not a puddle, not a fork's fence) @param {number} state @param {string} kind */
export const clogsTake = (state, kind) => state === 1 && ['dead', 'deadbike', 'fence', 'cart', 'hurdle', 'bar', 'car'].includes(kind);

/** the stroopwafel: what it puts back, and when. Three wrong in a row puts the lamp out on purpose: a stroopwafel does not undo that */
export const STROOP = { lamp: 50 };
/** @param {number} state @param {number} wrongRow */
export const stroopSaves = (state, wrongRow) => state === 1 && wrongRow < 3;

/** the bell: it rings when a dead one in the bike's lane comes within reach metres; he steps step metres aside at speed m/s */
export const BELL = { reach: 7, step: 2.2, speed: 4.5 };
/** @param {number} state @param {boolean} zombie @param {number} lane @param {number} bikeLane @param {number} z metres, negative ahead */
export const bellRings = (state, zombie, lane, bikeLane, z) => state === 1 && zombie && lane === bikeLane && z < 0 && z > -BELL.reach;
/** which way he steps: off the road from an outer lane, from the middle by where he stands (no random draw)
 * @param {number} lane @param {number} lanes @param {number} d where he stands on the road, metres */
export const bellSide = (lane, lanes, d) => lane === 0 ? -1 : lane === lanes - 1 ? 1 : (Math.floor(d) % 2 ? 1 : -1);

/** the dog treats: a wisp in the lane beside the bike drifts in over the last pull metres and is caught */
export const TREATS = { pull: 12 };
/** @param {number} state @param {number} lane @param {number} bikeLane */
export const treatsReach = (state, lane, bikeLane) => (state === 1 || state === 3) && Math.abs(lane - bikeLane) === 1;
/** how far a wisp beside him has drifted in, 0 to 1 @param {number} z metres, negative ahead */
export const treatsPull = z => { const k = Math.max(0, Math.min(1, 1 + z / TREATS.pull)); return k * k * (3 - 2 * k); };

// ---------- the crib note ----------
// What the crib shows is the fork's why line, never more, and never the answer. Decided 15 Nov 2026 from all 5,128 forks of
// the content (qa/test/items.test.mjs keeps the counts):
// - a gloss ("de hond = the dog", every word, look and listen fork and most readings) has no rule in it, only the answer:
//   those forks have no crib note;
// - a why line that names none of the fork's options is shown whole ("Like tengo frío, you have it cold: ...");
// - otherwise the rule part only: the line cut into clauses at a full stop, colon, semicolon or ", so", every clause that
//   names any option as a whole word (any case) left out. Any option, not only the right one: with two options "is is for
//   hij and zij" gives the answer away. What is left must be three words or more, or the fork has no crib note.
//   "Two dogs, plural: zijn." gives "Two dogs, plural."; "One toilet, so is er. In a question the verb comes first." gives
//   "One toilet. In a question the verb comes first."
const esc = (/** @type {string} */ s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** an option as a whole word in a text, any case; a hyphen ends a word (het-word names het) @param {string} text @param {string} form */
export const hasForm = (text, form) => !!form.trim() && new RegExp(`(^|[^\\p{L}\\p{N}'])${esc(form.trim())}($|[^\\p{L}\\p{N}'])`, 'iu').test(text);
/**
 * the crib note for a fork, or '' when it has none
 * @param {string} why the fork's why line (fork.w) @param {string[]} options the fork's options, the right one among them
 */
export function cribText(why, options) {
  const w = String(why || '').trim(), o = (options || []).filter(Boolean);
  if (!w || !o.length || w.includes('=')) return '';
  const names = (/** @type {string} */ p) => o.some(f => hasForm(p, f));
  if (!names(w)) return w;
  // clauses, each with the mark that ended it: a full stop, ?, colon or semicolon (kept on the clause), or ", so" (a comma)
  const segs = w.replace(/,\s+(?=so\s)/gi, ',\u0000').split(/(?<=[.:;?])\s+|\u0000/).map(x => x.trim()).filter(Boolean);
  const kept = segs.map(x => names(x) ? '' : x);
  let out = '';
  kept.forEach((x, i) => {
    if (!x) return;
    const soft = /[:;,]$/.test(x) && !!kept[i + 1];   // a colon, semicolon or the comma before "so" stays only when what it leads into stays
    out += (out ? ' ' : '') + (soft ? x : x.replace(/[,:;]+$/, '').replace(/([^.?])$/, '$1.'));
  });
  return out.split(' ').length < 3 ? '' : out;
}
/** seconds the crib note adds to the fork's reading budget: 0.35 s a word, as the why card (src/reading.js whyBudget) @param {string} text */
export const cribSecs = text => text ? 0.35 * text.trim().split(/\s+/).length : 0;
