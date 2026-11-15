// @ts-check
// Writing mode (PLAN.md phase 6, BACKLOG A2): which forks the player writes instead of steering, what the gap expects, and
// how long the bike gives him to read and type it.
// Pure: no window, no imports. The game imports it (src/plan.js, src/hud.js, src/flow.js); qa/test/write.test.mjs tests it in Node.
//
// The ladder (settings.write in the save, chosen on the mission card). Each step adds forks where producing the form teaches
// more than recognising it:
//   0  off: every fork is steered, as before.
//   1  Spelling forks (the forks labelled Spelling, PLAN.md 3c): 't kofschip, -d or -t, plurals. He types the form and never
//      sees a wrong one.
//   2  and de or het: the article of a de/het item (the noun may follow), a one-word de/het gap in a sentence, and the words
//      he has already got right once (word, look and listen items: the article and the noun, from the English, from the thing
//      under the marker, or from the voice: that last one is dictation).
//   3  and every one-word gap in a sentence (a verb form, a past participle, a comparison, a number word).
// Not written, at any step: gaps of two or more words and whole sentences (word order, "kwart over negen", "heb opgelost").
// On a moving bike they need more time than any reading budget gives, and the matcher would need every word order Dutch
// allows. Readings (the answer is English) and the first ride's teaching forks are not written either.

export const WRITE_LEVELS = [
  { id: 0, label: 'Steer: pick the signs' },
  { id: 1, label: 'Write the Spelling forms' },
  { id: 2, label: 'Write Spelling, de/het and known words' },
  { id: 3, label: 'Write every one-word gap' },
];
/** the step on the ladder each kind of written fork needs */
export const RUNG = { spell: 1, dehet: 2, word: 2, gap: 3 };
/** typing time on top of the reading budget: start (find the field, or tap it on a phone) and per letter of the right form.
 * 0.45 s a letter is a learner on a phone keyboard, about two letters a second. */
export const TYPE = { start: 2, perChar: 0.45 };
/** a delivery with a written gap pays this much more (BACKLOG A2) */
export const WRITE_FARE = 1.5;
/** a written gap right (not a typo) moves the item this many boxes: producing a form is stronger evidence than picking it */
export const WRITE_STEPS = 2;

/**
 * @typedef {{ o: string[], a: number, r?: string, read?: boolean, taskId?: string, entry?: any, task?: string, accept?: string[] }} WFork
 */
/** what kind of written fork this is, or '' when it is steered at any step. known: the item was right on a first try before
 * (word, look and listen items are written only then: he cannot produce a word he has never met)
 * @param {WFork} fork @param {boolean} known @returns {'spell' | 'dehet' | 'word' | 'gap' | ''} */
export function writeKind(fork, known) {
  const e = fork.entry || {};
  if (fork.read) return '';
  const right = String(fork.o[fork.a] || '').trim();
  if (!right) return '';
  if (e.dehet) return 'dehet';
  if (e.word || e.look || e.listen) return known ? 'word' : '';
  if (/\s/.test(right)) return '';   // two words or more: not yet
  if (fork.taskId === 'spell') return 'spell';
  if (fork.taskId === 'dehet') return 'dehet';
  return 'gap';
}
/** is this fork written at this step of the ladder? @param {WFork} fork @param {number} level @param {boolean} known */
export function isWritten(fork, level, known) {
  const k = writeKind(fork, known);
  return !!k && level >= RUNG[k];
}
/** what the gap expects: the right form, other spellings the content allows (accept on the fork's part or on the item), and
 * for a de/het item the noun that may follow the article
 * @param {WFork} fork @returns {{ expected: string, accept: string[], noun: string }} */
export function wantOf(fork) {
  const e = fork.entry || {};
  const accept = [].concat(fork.accept || [], e.accept && !e.parts ? e.accept : []).filter(Boolean);
  const noun = e.dehet && Array.isArray(e.parts) && typeof e.parts[1] === 'string' ? e.parts[1] : '';
  return { expected: String(fork.o[fork.a]), accept, noun };
}
/** seconds the sign waits for a written fork: its reading budget (readBudget in src/reading.js, passed in: the pure modules
 * import nothing) plus the typing time of the right form
 * @param {WFork} fork @param {number} read */
export function writeBudget(fork, read) {
  const letters = [...String(fork.o[fork.a]).trim()].length;
  return read + TYPE.start + TYPE.perChar * letters;
}
