// @ts-check
// Writing mode (PLAN.md phase 6, BACKLOG A2): is what the player typed in the gap the right form? And which letters of the
// right form differ from what he typed, for the why line.
// Pure: no window, no imports. The game imports it (src/flow.js, src/hud.js); qa/test/match.test.mjs tests it in Node.
//
// The policy, in three verdicts:
//   right  the same form. Case does not count (Het = het), nor space around it or inside it (two spaces = one), nor a full
//          stop, comma, question or exclamation mark at the end. Curly and straight apostrophes are the same mark (’t = 't,
//          z’n = z'n, pizza’s = pizza's), and the one-glyph ĳ is ij. An alternate spelling the content lists (accept) is right.
//          A de/het gap is right with the article alone or with the article and its noun (het, het huis).
//   typo   the right letters with a mark missing, added or swapped: an accent (één, vóór, hé: Dutch writes these stress marks
//          only where the word could be misread, Team Taaladvies, "een / één"), a trema (ideeën, België: the spelling needs it,
//          but without it the letters are no other word), or y typed for ij (fijn as fyn). A typo counts as right for the ride
//          (delivered, lamp, fare) but only as one box step in the learner model, and the card shows the form with the mark.
//   wrong  anything else. There is no edit distance: one letter off is wrong, because one letter is often another real word
//          (werkt, werkte; de, het) or exactly the spelling the fork asks for (pizza's, pizzas; gewerkt, gewerkd). A missing
//          apostrophe is wrong for the same reason. A word item without its article (hond for de hond) is wrong.
//   empty  nothing typed: wrong, and the card says nothing was written.

/** apostrophe-like marks a keyboard or a phone may give: right and left single quotes, backtick, acute, modifier apostrophe, prime */
const APOS = /[’‘`´ʼ′]/g;

/** the form as typed, with what does not count taken out: apostrophes made straight, ĳ as ij, space trimmed and single,
 * final punctuation dropped. Case is kept (fold() drops it) so the why line can show what he wrote.
 * @param {string} s */
export function clean(s) {
  return String(s == null ? '' : s).normalize('NFC').replace(APOS, "'").replace(/ĳ/g, 'ij').replace(/Ĳ/g, 'IJ')
    .replace(/\s+/g, ' ').trim().replace(/[\s.,!?;:]+$/, '').trim();
}
/** what "right" compares: clean() in lower case @param {string} s */
export const fold = s => clean(s).toLocaleLowerCase('nl');
/** what "typo" compares: fold() without accents and tremas, ij written as y @param {string} s */
export const loose = s => fold(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ij/g, 'y');

/**
 * @typedef {{ expected: string, accept?: string[], noun?: string }} Want
 *   expected: the right form of the gap; accept: other spellings the content allows; noun: for a de/het gap, the noun that may
 *   follow the article
 * @typedef {{ verdict: 'right' | 'typo' | 'wrong' | 'empty', ok: boolean, form: string, typed: string, why: string }} Verdict
 *   ok: right or typo; form: the right form to show (the one he came closest to); typed: what he typed, cleaned; why: '' or a
 *   short English note on what went wrong ('article', 'noun')
 */

/** the forms that count as right for a gap @param {Want} want @returns {string[]} */
export function forms(want) {
  const base = [want.expected, ...(want.accept || [])].filter(f => clean(f));
  if (!want.noun) return base;
  return base.concat(base.map(f => `${f} ${want.noun}`));
}

/** the verdict on one typed gap @param {string} typed @param {Want} want @returns {Verdict} */
export function match(typed, want) {
  const t = clean(typed), all = forms(want), expected = clean(want.expected);
  if (!t) return { verdict: 'empty', ok: false, form: expected, typed: '', why: '' };
  const ft = fold(t);
  for (const f of all) if (fold(f) === ft) return { verdict: 'right', ok: true, form: clean(f), typed: t, why: '' };
  const lt = loose(t);
  for (const f of all) if (loose(f) === lt) return { verdict: 'typo', ok: true, form: clean(f), typed: t, why: '' };
  // wrong: say why when it is plain. The noun without its article (word items), or the right article with another noun
  let why = '';
  const art = /^(de|het|een)\s+(.+)$/i.exec(expected);
  if (art && (fold(art[2]) === ft || loose(art[2]) === lt)) why = 'article';
  else if (want.noun && fold(t.split(' ')[0]) === fold(expected) && t.includes(' ')) why = 'noun';
  return { verdict: 'wrong', ok: false, form: expected, typed: t, why };
}

/** the right form in runs, with the letters that differ from what he typed marked: [[text, marked], ...]. The letters are
 * lined up by their longest common subsequence (case does not count, accents do), so one wrong letter marks one letter, a
 * missing letter marks the letter he left out, and a letter too many marks the letter of the form beside it. Nothing typed
 * marks nothing.
 * @param {string} expected @param {string} typed @returns {[string, boolean][]} */
export function markDiff(expected, typed) {
  const e = clean(expected), t = clean(typed);
  if (!t || !e) return e ? [[e, false]] : [];
  const a = [...e], b = [...t], A = a.map(c => c.toLocaleLowerCase('nl')), B = b.map(c => c.toLocaleLowerCase('nl'));
  const n = a.length, m = b.length, L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  /** @type {[string, boolean][]} */ const runs = [];
  const put = (/** @type {string} */ c, /** @type {boolean} */ mk) => { const r = runs[runs.length - 1]; if (r && r[1] === mk) r[0] += c; else runs.push([c, mk]); };
  // a letter he typed that the form does not have (brooden for broden) marks the letter of the form beside the place he put it
  // (only when he did not also leave a letter out there: then it was a letter typed otherwise, and that one is marked)
  const mark = new Array(n).fill(false), isL = (/** @type {string} */ c) => /\p{L}/u.test(c);
  const near = (/** @type {number} */ k) => { const at = k > 0 && a[k - 1] !== ' ' ? k - 1 : k; if (at < n && a[at] !== ' ') mark[at] = true; };
  let i = 0, j = 0, extra = -1;   // extra: a letter too many is waiting, beside form letter i
  while (i < n) {
    if (j < m && A[i] === B[j]) { if (extra >= 0) near(extra); extra = -1; i++; j++; }
    else if (j < m && L[i][j + 1] >= L[i + 1][j]) { if (isL(b[j])) extra = i; j++; }
    else { extra = -1; mark[i] = a[i] !== ' '; i++; }
  }
  if (extra >= 0 || (j < m && b.slice(j).some(isL))) near(n);   // letters too many at the end
  for (let k = 0; k < n; k++) put(a[k], mark[k]);
  return runs;
}
