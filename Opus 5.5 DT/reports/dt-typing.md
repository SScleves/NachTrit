# Phase 6 on `dt/typing`: writing mode (15 Nov 2026)

Branch `dt/typing` (https://github.com/SScleves/NachTrit/tree/dt/typing), worktree `/home/santi/dutch-arcade-wt/typing`, cut
from `main` at `8ee45ea` (NR_VERSION 44), now NR_VERSION 45. Served at `http://localhost:8783/index.html`. `main` was not
touched, nothing was pushed.

## Summary

The player can now write Dutch instead of only choosing it. On the mission card a new choice, "Signs or writing", has four
steps. At a written fork, the card's gap is a text field. He types only the missing piece and presses Enter. One sign
stands over the middle of the road, and it shows what he wrote once he sends it. Every lane rides through it. The reading
budget and the go key still work: the bike waits the reading time plus the typing time, and Enter is go. A wrong answer
takes the same why card, the same return later in the ride and the same learner model as a steered miss. The right form
on that card has the letters he got wrong underlined in red. A clean written answer moves the item two boxes up instead
of one.

With writing off, nothing changes. The seeded rides of levels 1 and 75 are identical to main field by field. The only
difference is that the stored save is 12 bytes longer, because of the new empty `"wstars":{}`.

## 1. What was built

| Piece | File |
|---|---|
| The matcher, pure, with `markDiff` for the marked letters | `src/match.js` (https://github.com/SScleves/NachTrit/blob/dt/typing/src/match.js) |
| Which forks are written, the gap's expected form, the typing budget | `src/write.js` (https://github.com/SScleves/NachTrit/blob/dt/typing/src/write.js) |
| The field, Enter and Escape, the sign relabel, the phone layout | `src/writeui.js` (https://github.com/SScleves/NachTrit/blob/dt/typing/src/writeui.js) |
| One sign, no fences, the typing budget, a quiet tail before the fork, fare x1.5 | `src/plan.js` |
| The verdict, two box steps, written stars, the end-card line | `src/flow.js`, `src/learn.js` (`noteItem` steps), `src/save.js` |
| The gap as a field, "You wrote", the marked letters | `src/hud.js` (three small edits; no change to the HUD row) |
| The field keeps its keys | `src/input.js` (one guard) |
| The mission card choice | `src/map.js`, `index.html` |
| 74 matcher cases plus the fork rules | `qa/test/typing.test.mjs` (https://github.com/SScleves/NachTrit/blob/dt/typing/qa/test/typing.test.mjs) |
| The typist in the ride harness | `qa/ride.mjs --write N --typist right|wrong|typo|slow|mix` |
| The frames on the GPU | `qa/dt/write-shots.mjs` (https://github.com/SScleves/NachTrit/blob/dt/typing/qa/dt/write-shots.mjs) |
| `accept` in the content schema and the validator | `qa/lib/validate.mjs`, `CONTENT-BRIEF.md` |
| Speaking, left out | `IDEAS.md` |

## 2. Decisions Santi should know about

1. **The ladder (PLAN 6.2).** The setting `settings.write` is a step, chosen on the mission card:
   - 0, steer: every fork is a set of signs, as before. This is the default.
   - 1, Spelling: the forks labelled Spelling.
   - 2, Spelling, de/het and known words: the article of a de/het item, a one-word de/het gap, and word, look and listen items he
     has already got right once on a first try. He types the article and the noun. A listen item is then dictation.
   - 3, every one-word gap: verb forms, participles, comparisons, number words.
   Whole sentences and gaps of two or more words are not written at any step (word order, "kwart over negen", "heb opgelost").
   On a moving bike they need more time than any reading budget gives, and the matcher would need to know every word order
   Dutch allows. Readings stay steered, because their answer is English. The teaching forks of a first ride stay steered.
   A word he has never met is never written, because he cannot produce it yet. On a first ride of level 1 at step 3,
   that leaves 1 written gap; on the second ride, 17.
2. **The matcher has three verdicts and no fuzzy matching.**
   - **Right:** case does not count, nor space around or inside the gap, nor a final full stop, comma, question or
     exclamation mark. Curly and straight apostrophes are the same mark ('t, z'n, pizza's), the one-glyph ĳ is ij, and an
     `accept` spelling from the content counts. A de/het gap is right with the article alone or with the article and its
     noun ("het" and "het huis"); with another noun ("het hond") it is wrong.
   - **Typo:** a missing, added or swapped accent or trema, or y typed for ij. It counts for the ride (delivery, lamp, fare)
     but moves the item one box, not two, and a toast shows the right form with the mark underlined: "Counts. This is how
     it is written, mark and all."
   - **Wrong:** everything else. One letter off is wrong (gewerkd, gewoont, brooden, stur, bell), because one letter is
     often another real word (werkt, werkte) or exactly the spelling the fork tests. A missing apostrophe is wrong too
     (pizzas, zn). A word item without its article ("hond" for "de hond") is wrong.
   - **Sources for the accent policy.** Team Taaladvies, "een / één"
     (https://www.vlaanderen.be/taaladvies/taaladviezen/een-een): accents go on één only where it could be misread as the
     article; elsewhere they are "overbodig", unnecessary. So a missing stress accent is not a different word in the writer's
     intent, and it is a typo, not wrong. The trema is required spelling. Team Taaladvies, "Klinkerbotsing (koppelteken of
     trema)"
     (https://www.vlaanderen.be/team-taaladvies/spellingregels/aaneenschrijven/aaneenschrijven-02-klinkerbotsing-koppelteken-of-trema),
     gives ideeën as the example. But "ideeen" is no other word, so a missing trema is a typo too, and it is shown, not
     forgiven silently.
3. **Escape gives up the gap.** It counts as wrong, and the bike rides on (BACKLOG A2). Enter on an empty field does
   nothing. A gap typed but not sent is judged at the sign as it stands.
4. **Typing time.** A written fork's budget is its reading budget plus 2 s to find the field, plus 0.45 s a letter of the
   right form. That is about two letters a second, a learner on a phone keyboard. A de/het gap gets 3 + 2 + 1.35 = 6.35 s,
   and "gereserveerd" in a sentence about 11 s. The same wait mechanism holds the bike, so the "near-stop up to 10 s without
   the go key" default still applies, and Enter is the answer to it.
5. **The road before a written fork.** Its card, and so its field, can come up during the last metres of the filler. Those
   last 30 m therefore have wisps but no obstacles, because a player typing cannot steer. A fare with a written gap pays half
   as much again (BACKLOG A2).
6. **Writing progress in the save (PLAN 6.1).** No new storage key. `settings.write` holds the step. `wstars` holds the best
   stars of rides that had a written gap; such a ride also counts in the normal stars, so it opens the map. Each item record
   gets a fifth number, the times written right, which appears once he first writes the item right. The paste code carries
   both in a section after everything an older page reads. Codes made before this branch still load (tested), and an older
   page reading a new code ignores the extra section.
7. **The letter hint stays.** On levels whose hint is "letter", the first letter still shows after the field, as "(b…)".
   That is the level's own setting, and it helps a writer more than a steerer.
8. **The phone.** With the soft keyboard open, `src/writeui.js` uses `visualViewport`. During a ride in writing mode,
   whenever the visible part is under 600 px high (and at most 700 px wide), the picture is drawn into the visible part only.
   The card then sits at its bottom, just above the keys, with the field next to them. The sign stays in the middle of the
   picture above. When he has nothing to say, the who line and the fare are hidden; on a miss, "You wrote" stays. The same
   layout serves any short portrait window, so a desktop browser at 390 by 470 shows it, and that is how it was tested. A phone
   does not open its keyboard on its own, so the field says "tap" and he taps it.

## 3. Measured

**Tests.** `npm test`: the version check, validate (0 errors, 0 warnings, all audits) and 192 unit tests pass. The matcher
table has 74 cases, at least one for every tolerance and every rejection: case, whitespace, final punctuation, five kinds of apostrophe, missing and added apostrophes, accents, tremas, ij and y, one letter off, de/het with and without the noun, a missing article, accept spellings, and nothing typed. Beyond the table there are tests for the
reason given on a wrong answer, `markDiff`, the ladder, `wantOf`, `writeBudget`, two box steps in `noteItem`, the save with
writing data (normalize, file, code) and an old-format code.

**Writing off, against main** (`node qa/ride.mjs 1,75`, seed 1, SwiftShader):

| Level | result | delivered | right | lamp left | lowest | game s |
|---|---|---|---|---|---|---|
| 1 | home | 20/20 | 20 | 97.2 | 82.3 | 267.6 |
| 75 | home | 20/20 | 25 | 63.9 | 59.8 | 279 |

These are identical to main. Of the 50 report fields compared, only `save.stored` differs (584 to 596 bytes, the empty
`wstars`).

**Writing on** (`--write 3`; the typist waits 1.5 s, types 3 letters a second through the field, then presses Enter):

| Ride | result | delivered | right / wrong | written gaps (right, typo, wrong) | lamp left | lowest | game s |
|---|---|---|---|---|---|---|---|
| L1, first ride, right typist | home | 20/20 | 20 / 0 | 1 (1, 0, 0) | 88.7 | 82.3 | 262.5 |
| L75, right typist | home | 20/20 | 25 / 0 | 14 (14, 0, 0) | 67.1 | 67.1 | 226.8 |
| L75, slow typist (3 s, 1 letter a second) | home | 20/20 | 25 / 0 | 14, all sent before the sign | 76.2 | 76.2 | 286.7 |
| L75, mix (right, right, typo, wrong, slow) | home | 17/20 | 22 / 3 | 22 (18, 0, 4) | 71.7 | 59.2 | 305.6 |
| L1 then L1 again, L6, L41 in one profile, right | home x4 | 20, 20, 20, 24/24 | no misses | 1, 17, 3, 24 | 88.7, 97.4, 95.1, 92.1 | 82.3, 82.3, 81.8, 78.3 | |
| L1, L1, L7, L41, mix | home x4 | 20, 15, 15, 17/23 | | 1, 22, 7, 30 | 88.7, 89.3, 87.2, 67 | 82.3, 69.7, 76.3, 50.4 | |
| L41 and L75 at 390 by 470 (keyboard layout), mix | home x2 | 18/24, 17/20 | | 30 (24, 0, 6), 22 (18, 0, 4) | 82.2, 75.6 | 72.7, 59.2 | |

The slow typist (1 letter a second after 3 s) still sent every gap before the sign, because the wait gives up only after
1.6 times the budget plus 2 s. The longest gap, "verveelden", took 13 s against a 9.5 s budget. The lamp is not harder in
writing mode: on level 75 it ends higher, because Enter ends the wait sooner than reading out the budget does.

A first version lost 30 wisps on level 75 (lamp 25.6) by emptying the whole 30 m tail before a written fork. The tail now
keeps its wisps and drops only obstacles. The typist's autopilot steers for wisps only after Enter, when the field has let
go of the keys.

**Reading time** (`node qa/dt/reading-time.mjs http://localhost:8783/index.html 75 --gpu --write 3`). This bot never types,
so it shows the bike waiting a written fork's whole budget. All 6 forks before the third wrong answer met their budget,
with a minimum margin of 0.80 s. The written ones got 8.3, 6.4 and 10.1 s budgets and 9.6, 7.4 and 11.5 s of legible time.

**Draw calls** on the GPU (Intel, headless Chrome, `qa/dt/write-shots.mjs`): 406 to 475 in every frame, under 600. Page
errors: 0.

## 4. Frames (real GPU, looked at)

Directory: `/home/santi/dutch-arcade-wt/typing/qa/out/write-shots/final/`, one PNG per job and size: `spell-`, `dehet-`, `miss-`
and `typo-` at `laptop` (1280 by 800), `phone` (390 by 844) and `kbd` (390 by 470, the phone with its keyboard open).
The answers were typed with `page.keyboard` into the field; on the phone sizes the field was tapped first.
- **Spelling** (level 6, "Mag ik twee [broden], alstublieft?"): the field holds "broden" in the sentence. The sign "…" stands
  in the middle of the road, and the hint reads "Write the missing Dutch. Enter rides on, Esc gives up." With the keyboard,
  the card sits at the bottom of the 470 px and the sign at y 224, clear of it.
- **de/het** (level 41, "het clubhuis"): the field is before the noun, with the meaning beside it.
- **Miss** (typed "brooden"): "You wrote ~~brooden~~", the sentence with "broden" in green, the doubled o marked, and the why line
  "brood opens up in the plural, so one o is enough: bro-den."
- **Typo** (typed "tweeenveertig" for "tweeënveertig"): the sign shows "tweeenveertig", the word flies up the street, and
  the toast shows "tweeënveertig" with the ë underlined: "Counts. This is how it is written, mark and all."

## 5. Open

- On a real phone, the soft keyboard and `visualViewport` are untested. The emulation shrinks the window, so the layout
  path is the same, but iOS scrolling the page on focus is a real-device question. Santi's check: open
  `http://<laptop>:8783/index.html?write=3` on the phone, ride level 41 and tap the gap.
- At 390 px wide, the HUD's streak pill runs under the sound button once a streak shows (seen in `typo-kbd.png`). This is
  not new on this branch, and the HUD was left alone because `dt/shop` is changing it.
- Two-word gaps and whole sentences are not written (see 2.1). The word book does not show the times written yet; the number
  is stored.
- Content has no `accept` entries yet. The schema, validator and brief are ready.

## 6. What Santi should try

1. `http://localhost:8783/index.html`, the map, level 6 (Kinderdijk), set "Signs or writing" to "Write the Spelling forms",
   and ride. At a Spelling fork, type the form and press Enter. Type "brooden" once to see the marked miss.
2. Level 41 (Alblasserdam, 86 de/het items) at "Write Spelling, de/het and known words": type "het", or "het huis". Esc gives up.
3. Level 75 at "Write every one-word gap": the verb forms and comparisons are typed.
4. On the phone at 390 by 844: the same address with `?write=3`, level 41. Tap the gap. The card should sit just above the
   keyboard, with the sign visible above it.
5. Shortcut for any level: `?write=0` to `?write=3` in the address sets the step, as the mission card does.

Checks to rerun: `npm test`; `node qa/ride.mjs 1,75` (writing off, the numbers above); `node qa/ride.mjs 75 --write 3 --typist mix`;
`flock /tmp/nachtrit-browser.lock node qa/dt/write-shots.mjs`.
