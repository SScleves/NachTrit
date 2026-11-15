// The shop's items (src/items.js): prices from the fare table, buying, what a ride carries, the stroopwafel, the bell and the
// dog treats as numbers, and the crib note over every fork of the content: it never shows a gloss, never names an option,
// and the counts of forks with and without one stay where they were decided (15 Nov 2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { ITEMS, SHOP_ITEMS, CONSUMABLES, MAX_OWN, rideWorth, priceOf, itemOf, buy, carryFrom, carrying, STROOP, stroopSaves, BELL, bellRings, bellSide,
  TREATS, treatsReach, treatsPull, hasForm, cribText, cribSecs } from '../../src/items.js';
import { noteItem, noteSeen } from '../../src/learn.js';
import { emptySave } from '../../src/save.js';
import { itemToEntry } from '../../src/forks.js';
import { ROOT, content_, lanesOf, withSeed, forksOfEntry } from './helpers.mjs';

const fctx = { window: {} }; vm.createContext(fctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'fares.js'), 'utf8'), fctx, { filename: 'fares.js' });
const F = fctx.window.FARES;

test('prices: a ride\'s worth from the fare table, a clean ride buys about one item, the Tikkie a whole town', () => {
  assert.equal(rideWorth(1, F.fareFor), 4600, 'tier 1: 20 x € 2,00 and six tip euros');
  assert.equal(rideWorth(7, F.fareFor), 10600); assert.equal(rideWorth(13, F.fareFor), 16600);
  const p = id => priceOf(itemOf(id), 1, F.fareFor);
  assert.deepEqual(['stroop', 'bell', 'treats', 'crib', 'tikkie'].map(p), [4600, 2750, 3700, 2300, 36800]);
  for (let t = 1; t <= 13; t++) for (const it of ITEMS) assert.equal(priceOf(it, t, F.fareFor) % 50, 0, `${it.id} tier ${t} in 50 cents`);
  // L1 seed 1 earns € 43,50 clean (qa/ride.mjs): one item, never two of the dearer ones
  const l1 = 4350, cons = CONSUMABLES.map(p);
  assert.ok(cons.every(c => c <= l1 * 1.06), 'any one consumable for about one clean L1 ride');
  assert.ok(cons.filter(c => c >= 3700).every(c => c * 2 > l1));
  assert.ok(p('tikkie') > 8 * l1 * 0.95 && p('tikkie') < 10 * l1, 'the Tikkie: a whole town of rides');
});
test('buy: the purse pays, the bag fills, the Tikkie sets save.flags.tikkie once', () => {
  const s = emptySave(); s.purse = 10000;
  assert.deepEqual(buy(s, 'stroop', 4600), { ok: true, why: '' }); assert.equal(s.purse, 5400); assert.deepEqual(s.inv, { stroop: 1 });
  assert.deepEqual(buy(s, 'stroop', 5500), { ok: false, why: 'short' }); assert.equal(s.purse, 5400, 'nothing taken when short');
  assert.equal(buy(s, 'nope', 1).why, 'unknown');
  s.purse = 1e6; s.inv.bell = MAX_OWN; assert.equal(buy(s, 'bell', 2750).why, 'full');
  assert.ok(buy(s, 'tikkie', 36800).ok); assert.equal(s.flags.tikkie, 1); assert.equal(s.inv.tikkie, undefined, 'the Tikkie is a flag, not a thing in the bag');
  assert.equal(buy(s, 'tikkie', 36800).why, 'paid'); assert.equal(s.purse, 1e6 - 36800);
});
test('the bag: one of each owned rides along, nothing when nothing is owned', () => {
  assert.deepEqual(carryFrom({}), { stroop: 0, bell: 0, treats: 0, crib: 0, clogs: 0 }); assert.equal(carrying(carryFrom({})), false);
  assert.deepEqual(carryFrom({ stroop: 3, crib: 1, tikkie: 1, later: 2 }), { stroop: 1, bell: 0, treats: 0, crib: 1, clogs: 0 });
  assert.deepEqual(carryFrom({ clogs: 2, tulip: 1 }), { stroop: 0, bell: 0, treats: 0, crib: 0, clogs: 1 }, 'phase 7: kept clogs ride along; a timed power-up is never kept');
  assert.equal(carrying({ stroop: 2 }), true, 'a spent item still shows, dimmed');
});
test('stroopwafel: half a lamp, once, never after three wrong in a row', () => {
  assert.equal(STROOP.lamp, 50);
  assert.equal(stroopSaves(1, 0), true); assert.equal(stroopSaves(1, 2), true);
  assert.equal(stroopSaves(2, 0), false, 'spent'); assert.equal(stroopSaves(0, 0), false, 'not carried');
  assert.equal(stroopSaves(1, 3), false, 'three wrong in a row is the rule, not the lamp');
});
test('bell: rings for a dead one in the lane within reach ahead, once; he steps off the road from an outer lane', () => {
  assert.equal(bellRings(1, true, 1, 1, -5), true);
  assert.equal(bellRings(1, true, 1, 1, -BELL.reach - 0.1), false, 'too far'); assert.equal(bellRings(1, true, 1, 1, 0.2), false, 'behind');
  assert.equal(bellRings(1, true, 0, 1, -3), false, 'another lane'); assert.equal(bellRings(1, false, 1, 1, -3), false, 'a fence does not hear');
  assert.equal(bellRings(2, true, 1, 1, -3), false, 'once a ride');
  assert.equal(bellSide(0, 3, 10), -1); assert.equal(bellSide(2, 3, 10), 1); assert.equal(bellSide(1, 2, 10), 1);
  assert.equal(bellSide(1, 3, 10), bellSide(1, 3, 10.5), 'no random draw: the same place gives the same side');
  assert.ok(BELL.step >= 2, 'a lane is about 2.2 m: he leaves it');
});
test('dog treats: the lane beside, not two over; the pull grows to 1 at the bike', () => {
  assert.equal(treatsReach(1, 0, 1), true); assert.equal(treatsReach(3, 2, 1), true, 'working');
  assert.equal(treatsReach(1, 2, 0), false); assert.equal(treatsReach(1, 1, 1), false, 'his own lane needs no treats');
  assert.equal(treatsReach(0, 0, 1), false); assert.equal(treatsReach(2, 0, 1), false);
  assert.equal(treatsPull(-TREATS.pull - 1), 0); assert.equal(treatsPull(0), 1); assert.ok(treatsPull(-6) > 0.4 && treatsPull(-6) < 0.6);
});
test('crib note: a whole line, the rule part, or nothing', () => {
  assert.equal(cribText('de hond = the dog', ['de hond', 'de sloot']), '', 'a gloss has no rule');
  assert.equal(cribText('Schat, ik ben thuis. = Honey, I\'m home.', ['Honey, I\'m home.', 'I\'m cold.']), '');
  assert.equal(cribText('Like tengo frío, you have it cold: ik heb het koud.', ['I\'m cold.', 'I have a cold.']), 'Like tengo frío, you have it cold: ik heb het koud.');
  assert.equal(cribText('Two dogs, plural: zijn.', ['zijn', 'is']), 'Two dogs, plural.');
  assert.equal(cribText('One toilet, so is er. In a question the verb comes first.', ['Is er', 'Zijn er']), 'One toilet. In a question the verb comes first.');
  assert.equal(cribText('Morgen takes slot 1, so the verb comes second: ga ik.', ['ga ik', 'ik ga']), 'Morgen takes slot 1, so the verb comes second.');
  assert.equal(cribText('raam is a het-word: het raam.', ['Het', 'De']), '', 'het-word names het');
  assert.equal(cribText('je and jij both take bent. is is for hij and zij.', ['bent', 'is']), '', 'a clause with a wrong option goes too');
  assert.equal(cribText('', ['a']), ''); assert.equal(cribText('Plural.', ['zijn']), 'Plural.', 'a line that names nothing is shown whole');
  assert.equal(hasForm('Paola is one person', 'is'), true); assert.equal(hasForm('this', 'is'), false);
  assert.equal(cribSecs('One ball, so stem plus t.'), 0.35 * 6);
});
test('crib note over every fork of the content: never an option, never a gloss, coverage as decided', () => {
  const { levels } = content_(), n = { forks: 0, crib: 0, build: 0, buildCrib: 0, vocab: 0, vocabCrib: 0 };
  withSeed(7, () => { for (const lv of levels) for (const item of lv.items) {
    const e = itemToEntry(item, lv.items, lanesOf(lv)), vocab = !!(e.word || e.look || e.listen);
    for (const f of forksOfEntry(e)) {
      const t = cribText(f.w, f.o); n.forks++; if (t) n.crib++;
      if (vocab) { n.vocab++; if (t) n.vocabCrib++; }
      if (!e.read && !e.dehet && !vocab) { n.build++; if (t) n.buildCrib++; }
      if (!t) continue;
      for (const o of f.o) assert.ok(!hasForm(t, o), `crib of "${f.w}" names "${o}"`);
      assert.ok(!t.includes('='), t); assert.ok(t.split(' ').length >= 3, t); assert.ok(!/!/.test(t), t);
    }
  } });
  assert.equal(n.vocabCrib, 0, 'word, look and listen forks have no crib note');
  assert.ok(n.buildCrib / n.build > 0.7, `grammar forks with a crib note: ${n.buildCrib} of ${n.build}`);
  assert.ok(n.crib > 2000 && n.crib < n.forks / 2, `${n.crib} of ${n.forks}`);
});
test('learner model: an answer with the crib is seen, the box stays, never right on the first try', () => {
  const items = {};
  noteItem(items, 'k1', true, 1); noteItem(items, 'k1', true, 3); assert.deepEqual(items.k1, [3, 2, 2, 3]);
  noteSeen(items, 'k1', 5); assert.deepEqual(items.k1, [3, 3, 2, 5], 'seen +1, last ride 5, box 3 and right 2 unchanged');
  noteSeen(items, 'new', 6); assert.deepEqual(items.new, [1, 1, 0, 6]);
});
test('item text: Dutch names, no exclamation marks, every consumable has an icon and a description', () => {
  for (const it of ITEMS) { assert.ok(!/!/.test(it.nl + it.en), it.id); assert.ok(it.icon && it.en.length > 20, it.id); }
  assert.deepEqual(SHOP_ITEMS.map(i => i.nl), ['Een stroopwafel', 'Een hardere bel', 'Hondenkoekjes', 'Een spiekbriefje', 'Het Tikkie van één cent'], 'the shop sells what Santi approved, nothing more');
  assert.deepEqual(ITEMS.filter(i => i.road).map(i => i.nl), ['Een tulp', 'Klompen', 'Een kop koffie', 'Een vlaggetje'], 'phase 7: the power-ups are found on the road');
  assert.equal(itemOf('tikkie').flag, 'tikkie', 'the Amsterdam ending reads save.flags.tikkie');
});
