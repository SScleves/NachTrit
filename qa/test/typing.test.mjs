// Writing mode (PLAN.md phase 6, BACKLOG A2): the matcher (src/match.js) and the fork rules (src/write.js).
// The matcher table has one row per case: what he typed, what the gap wants, the verdict. BACKLOG A2 asks for at least 60
// cases with every tolerance and every rejection; the count is checked below.
import test from 'node:test';
import assert from 'node:assert/strict';
import { clean, fold, loose, match, markDiff, forms } from '../../src/match.js';
import { writeKind, isWritten, wantOf, writeBudget, RUNG, TYPE, WRITE_LEVELS } from '../../src/write.js';
import { readBudget } from '../../src/reading.js';

const W = (expected, extra = {}) => ({ expected, ...extra });
const deHuis = W('het', { noun: 'huis' }), deHond = W('de', { noun: 'hond' });
// [typed, want, verdict, note]
const CASES = [
  // exact
  ['gewerkt', W('gewerkt'), 'right', 'exact'],
  ['de hond', W('de hond'), 'right', 'article and noun'],
  // case does not count
  ['Gewerkt', W('gewerkt'), 'right', 'capital typed'],
  ['het', W('Het'), 'right', 'sentence-initial capital not typed'],
  ['GEWERKT', W('gewerkt'), 'right', 'caps lock'],
  ['De Hond', W('de hond'), 'right', 'title case'],
  ['IJs', W('ijs'), 'right', 'IJ capital pair'],
  // whitespace
  ['  gewerkt', W('gewerkt'), 'right', 'leading spaces'],
  ['gewerkt   ', W('gewerkt'), 'right', 'trailing spaces'],
  ['\tgewerkt\n', W('gewerkt'), 'right', 'tab and newline'],
  ['de  hond', W('de hond'), 'right', 'two spaces inside'],
  ['de hond', W('de hond'), 'right', 'no-break space from a phone'],
  // final punctuation
  ['gewerkt.', W('gewerkt'), 'right', 'full stop'],
  ['gewerkt?', W('gewerkt'), 'right', 'question mark'],
  ['gewerkt!', W('gewerkt'), 'right', 'exclamation mark'],
  ['de hond, ', W('de hond'), 'right', 'comma and space'],
  ['gewerkt…', W('gewerkt'), 'wrong', 'an ellipsis is not punctuation we drop'],
  // apostrophes
  ["'t", W("'t"), 'right', "straight 't"],
  ['’t', W("'t"), 'right', "curly 't"],
  ['‘t', W("'t"), 'right', "left quote 't"],
  ["z'n", W('z’n'), 'right', "straight typed, curly expected z'n"],
  ['z’n', W("z'n"), 'right', "curly z'n"],
  ['m`n', W("m'n"), 'right', "backtick m'n"],
  ['pizza’s', W("pizza's"), 'right', "curly plural pizza's"],
  ['auto´s', W("auto's"), 'right', "acute accent as apostrophe"],
  ['pizzas', W("pizza's"), 'wrong', 'missing apostrophe: the spelling the fork asks'],
  ['zn', W("z'n"), 'wrong', "missing apostrophe in z'n"],
  ["pizza's", W('pizzas'), 'wrong', 'an apostrophe where none belongs'],
  // accents: stress marks are typos
  ['een', W('één'), 'typo', 'één without accents'],
  ['eén', W('één'), 'typo', 'één with one accent'],
  ['één', W('een'), 'typo', 'accents where none are written'],
  ['voor', W('vóór'), 'typo', 'vóór without accents'],
  ['He', W('Hé'), 'typo', 'hé without accent'],
  ['cafe', W('café'), 'typo', 'café without accent'],
  ['één', W('één'), 'right', 'één exact'],
  ['één', W('één'), 'right', 'één typed with combining accents'],
  // tremas are typos
  ['ideeen', W('ideeën'), 'typo', 'ideeën without trema'],
  ['ideeën', W('ideeën'), 'right', 'ideeën exact'],
  ['Belgie', W('België'), 'typo', 'België without trema'],
  ['tweeenveertig', W('tweeënveertig'), 'typo', 'tweeënveertig without trema'],
  ['knieën', W('knieën'), 'right', 'knieën exact'],
  // ij and y
  ['fyn', W('fijn'), 'typo', 'y for ij'],
  ['ĳs', W('ijs'), 'right', 'one-glyph ij'],
  ['blyven', W('blijven'), 'typo', 'y for ij inside'],
  // one letter off is wrong: no fuzzy match
  ['gewerkd', W('gewerkt'), 'wrong', "'t kofschip: d for t"],
  ['gewoont', W('gewoond'), 'wrong', 't for d'],
  ['werkte', W('werkt'), 'wrong', 'another real form'],
  ['werkt', W('werkte'), 'wrong', 'the shorter real form'],
  ['brooden', W('broden'), 'wrong', 'open syllable spelling'],
  ['stur', W('stuur'), 'wrong', 'a missing letter'],
  ['bell', W('bel'), 'wrong', 'a doubled letter'],
  ['gewerk', W('gewerkt'), 'wrong', 'cut short'],
  ['ge werkt', W('gewerkt'), 'wrong', 'split in two'],
  ['groter dan', W('groter'), 'wrong', 'more than the gap'],
  // de and het
  ['het', deHuis, 'right', 'the article alone'],
  ['het huis', deHuis, 'right', 'article with noun'],
  ['Het Huis.', deHuis, 'right', 'article with noun, capitals and full stop'],
  ['de', deHuis, 'wrong', 'the other article'],
  ['de huis', deHuis, 'wrong', 'the other article with the noun'],
  ['huis', deHuis, 'wrong', 'the noun alone'],
  ['het hond', deHuis, 'wrong', 'the right article with another noun'],
  ['de hond', deHond, 'right', 'de hond'],
  ['een', deHond, 'wrong', 'the indefinite article'],
  // word items: the article is part of the word
  ['hond', W('de hond'), 'wrong', 'the noun without its article'],
  ['het hond', W('de hond'), 'wrong', 'the wrong article'],
  ['de honden', W('de hond'), 'wrong', 'the plural'],
  // alternate spellings the content allows
  ['okee', W('oké', { accept: ['okee'] }), 'right', 'a listed alternate'],
  ['oke', W('oké', { accept: ['okee'] }), 'typo', 'the main form without accent'],
  ['ok', W('oké', { accept: ['okee'] }), 'wrong', 'not listed'],
  // nothing typed
  ['', W('gewerkt'), 'empty', 'empty'],
  ['   ', W('gewerkt'), 'empty', 'only spaces'],
  ['.', W('gewerkt'), 'empty', 'only a full stop'],
];

test('the matcher table has at least 60 cases', () => { assert.ok(CASES.length >= 60, `${CASES.length} cases`); });
for (const [typed, want, verdict, note] of CASES) {
  test(`match: ${note} (${JSON.stringify(typed)} for ${want.expected}${want.noun ? ' ' + want.noun : ''}) is ${verdict}`, () => {
    const v = match(typed, want);
    assert.equal(v.verdict, verdict);
    assert.equal(v.ok, verdict === 'right' || verdict === 'typo');
  });
}
test('match says why when the article is missing or the noun is not the item\'s', () => {
  assert.equal(match('hond', W('de hond')).why, 'article');
  assert.equal(match('het hond', deHuis).why, 'noun');
  assert.equal(match('werkte', W('werkt')).why, '');
});
test('match gives the form he came closest to, and what he typed, cleaned', () => {
  const v = match('  Okee. ', W('oké', { accept: ['okee'] }));
  assert.equal(v.form, 'okee'); assert.equal(v.typed, 'Okee');
  assert.equal(match('het huis', deHuis).form, 'het huis');
  assert.equal(match('x', W('gewerkt')).form, 'gewerkt');
});
test('clean, fold, loose and forms', () => {
  assert.equal(clean(' z’n  boek. '), "z'n boek");
  assert.equal(fold('Het'), 'het');
  assert.equal(loose('Ideeën'), 'ideeen'); assert.equal(loose('fijn'), 'fyn');
  assert.deepEqual(forms(W('het', { noun: 'huis' })), ['het', 'het huis']);
});

const marked = runs => runs.map(([t, m]) => m ? `[${t}]` : t).join('');
test('markDiff marks the letters of the right form he typed otherwise or left out', () => {
  assert.equal(marked(markDiff('gewerkt', 'gewerkd')), 'gewerk[t]');
  assert.equal(marked(markDiff('broden', 'brooden')), 'br[o]den', 'a letter too many marks the letter beside it');
  assert.equal(marked(markDiff('bel', 'bell')), 'be[l]', 'a letter too many at the end');
  assert.equal(marked(markDiff('groter', 'groter dan')), 'grote[r]', 'a word too many marks the end of the form');
  assert.equal(marked(markDiff('stuur', 'stur')), 'stu[u]r');
  assert.equal(marked(markDiff('één', 'een')), '[éé]n');
  assert.equal(marked(markDiff('ideeën', 'ideeen')), 'idee[ë]n');
  assert.equal(marked(markDiff("pizza's", 'pizzas')), "pizza[']s");
  assert.equal(marked(markDiff('Het', 'het')), 'Het', 'case is not marked');
  assert.equal(marked(markDiff('de hond', 'hond')), '[de] hond', 'the space is never marked');
  assert.equal(marked(markDiff('gewerkt', '')), 'gewerkt', 'nothing typed: nothing marked');
  assert.equal(marked(markDiff('werkte', 'xyz')), '[werkte]');
});

// ---- which forks are written
const fork = (o, a, extra = {}, entry = {}) => ({ o, a, entry, ...extra });
test('writeKind: Spelling, de/het, known words, one-word gaps; never readings or two words', () => {
  assert.equal(writeKind(fork(['gewerkt', 'gewerkd'], 0, { taskId: 'spell' }), false), 'spell');
  assert.equal(writeKind(fork(['de', 'het'], 1, {}, { dehet: true }), false), 'dehet');
  assert.equal(writeKind(fork(['Het', 'De'], 0, { taskId: 'dehet' }), false), 'dehet');
  assert.equal(writeKind(fork(['de hond', 'de kat'], 0, {}, { word: true }), true), 'word');
  assert.equal(writeKind(fork(['de hond', 'de kat'], 0, {}, { word: true }), false), '', 'a word never met is not written');
  assert.equal(writeKind(fork(['de hond', 'de kat'], 0, {}, { listen: true }), true), 'word');
  assert.equal(writeKind(fork(['de molen', 'de brug'], 0, {}, { look: true }), true), 'word');
  assert.equal(writeKind(fork(['werkte', 'werkt'], 0, { taskId: 'past' }), false), 'gap');
  assert.equal(writeKind(fork(['krijg ik', 'ik krijg'], 0, { taskId: 'order' }), false), '', 'two words');
  assert.equal(writeKind(fork(['I am tired.', 'I am cold.'], 0, { read: true }), false), '', 'a reading');
});
test('isWritten climbs the ladder: Spelling, then de/het and words, then every one-word gap', () => {
  const spell = fork(['gewerkt', 'gewerkd'], 0, { taskId: 'spell' }), dh = fork(['de', 'het'], 1, {}, { dehet: true }), gap = fork(['werkte', 'werkt'], 0, { taskId: 'past' });
  assert.deepEqual([0, 1, 2, 3].map(l => isWritten(spell, l, false)), [false, true, true, true]);
  assert.deepEqual([0, 1, 2, 3].map(l => isWritten(dh, l, false)), [false, false, true, true]);
  assert.deepEqual([0, 1, 2, 3].map(l => isWritten(gap, l, false)), [false, false, false, true]);
  assert.equal(WRITE_LEVELS.length, 4); assert.deepEqual(RUNG, { spell: 1, dehet: 2, word: 2, gap: 3 });
});
test('wantOf: the right form, the accepted spellings, the de/het noun', () => {
  assert.deepEqual(wantOf(fork(['de', 'het'], 1, {}, { dehet: true, parts: [{}, 'huis'] })), { expected: 'het', accept: [], noun: 'huis' });
  assert.deepEqual(wantOf(fork(['oké', 'ok'], 0, { accept: ['okee'] })), { expected: 'oké', accept: ['okee'], noun: '' });
  assert.deepEqual(wantOf(fork(['de hond'], 0, {}, { word: true, accept: ['de hont'] })).accept, ['de hont'], 'an item-level accept on a word item');
});
test('writeBudget: the reading budget plus the typing time of the right form', () => {
  const f = fork(['gereserveerd', 'gereserveert'], 0, { taskId: 'spell' }), read = readBudget(f);
  assert.ok(Math.abs(writeBudget(f, read) - (read + TYPE.start + TYPE.perChar * 12)) < 1e-9);
  const dh = fork(['de', 'het'], 1, {}, { dehet: true });
  assert.ok(Math.abs(writeBudget(dh, readBudget(dh)) - (3 + TYPE.start + TYPE.perChar * 3)) < 1e-9);
});
