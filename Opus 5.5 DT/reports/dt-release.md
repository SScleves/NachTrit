# Phone, loading, night sounds, help, release prep (phase 8), branch `dt/release`, 15 November 2026

Built on `dt/release` from main 8cc1ae4 (NR_VERSION 48), now NR_VERSION 49. Not pushed, not tagged; waiting for the GPU check,
the merge, and Santi's own check on his Chrome and phone. The `v1.0` tag comes after that.
Repo: https://github.com/SScleves/NachTrit (branch `dt/release` once pushed).

## What the player gets

- **The phone's top row fits from 320 to 430 px.** Lamp, wallet, delivered, streak and the sound button stay on one row and never
  overlap; the lamp bar takes what is left. On a phone the Delivered pill says Home, so its label is short. The bag pill stays
  at the bottom right; the toast now sits above it (at 320x568 they overlapped). With the soft keyboard up in writing mode the
  bag moves to the top right, clear of the card. The 390 px bug (the streak pill under the sound button) is gone: at 390 the
  streak pill ends at 336 px and the button starts at 344.
- **The duck reads at phone size.** He folds over the bars until his head is down behind his shoulders (1.2 rad, was 0.62),
  and the camera dips 0.5 m with him, so the bar sweeps over the picture.
- **A loading line on first open.** Start is dimmed and a thin bar says "Loading the night." then "Loading the models: 3 of 8."
  Start comes up when the models are in, or after 8 s at most (the game then starts with the stand-in models, as before). After
  20 s with nothing: "Still loading. A slow line takes a while the first time. If nothing moves, reload the page."
- **Night sounds**, all made in the browser, no files: wind (brown noise through a slowly swept filter, with gusts), water
  (lapping, louder in the canal and sea towns), a church bell per town (each town its own pitch and number of strokes, the first
  6 to 12 s into a ride, then every half minute to a minute, far off), and the bike's freewheel ticking, louder when he coasts
  (slowing for a fork, under the why card, in the air). Low on the title and the map, full on a ride, a quarter while any Dutch
  line plays. Measured in Chrome: on a ride the night is about 36 dB under full scale (rms), some 12 dB under a voice line, and
  49 dB while one plays. Off with "Night sounds" in How to play (kept in `save.settings.ambience`).
- **How to play**, a button on the map: the keys (or, on a phone, the swipes) for steering, go, jump, duck, riding on after a
  wrong answer, the crib note, writing mode's Enter and Esc, and closing a screen; the nine task labels in their own colours with
  one line each and the AGAIN tag; the lamp; the word book; the shop with each item and the four power-ups; the bag; and two
  buttons, Dutch voice and Night sounds. Built from the game's own tables, so a new label or item shows up on its own.
- **The word book** shows, under a word written right in writing mode, "written right once" or "written right 4 times".
- **Home screen.** A manifest (`manifest.webmanifest`, full screen, dark) and an icon drawn in code: a night polder, the moon, a
  mill against it, the road and the bike's lamp on it (`tools/icon/draw.js`; `tools/icon/build.mjs` draws it on a canvas in a
  headless browser and writes `assets/icon/*.png`, committed). Also the favicon and the Apple touch icon.
- **A slow phone** loses resolution before it loses looks: the pixel ratio steps down to 0.6 (0.7 on a laptop), and only then the
  bloom goes. Ink lines and the colour grade stay.

## Loose ends tied

- **The old save keys are no longer written** (BACKLOG A4: one version after the save). They are still read and merged on load,
  so the live site's players lose nothing; a write removes them, so stale old keys cannot bring back what the save has let go
  (unlock off, an imported save). Tests updated (`qa/test/save.test.mjs`); `qa/run.mjs`, `qa/fares-play.mjs`,
  `qa/dt/first-five.mjs` and `qa/dt/unlock-check.mjs` now read stars and flags from the save.
- **180 voice files no line uses are removed** with `git rm` (they were not in `voice/ids.json`, so the game never fetched
  them). `node qa/voice-check.mjs`: 4965 lines, 4965 files, 59.5 MB (was 61.7), exit 0 (4964 after the intro fallback fix below). Undo: `git revert b42e417`.
- **README.md** is rewritten for the public repo (what the game is, how to play, how to run it, `npm test`). **LEVELS.md** now
  opens with how the game plays today (13 towns and their level ids, the task labels with colours, keys, the lamp's numbers,
  stars, moves, shop, word book, writing mode, sound); the October design follows, marked as history.

## The Dutch

`reports/dt-dutch-review.json`: all 28 findings were applied on 11 Nov (section 7 of `dt-dutch-review.md`; D3 resolved without a
change). Nothing was open, so no content line changed on this branch. One leftover: the painted intro's fallback caption for panel
8 in `src/intro.js` still had the old "Twee jaar hier en hij oefende nooit. ... Iedereen was er zo aardig over.", which the
11 Nov intro review had replaced in `intro/panel-8.js` ("nooit geoefend", "deed er zo aardig over"; *was er aardig over* is not
an idiom). It now matches; the reviewed line already had its voice file, so nothing was re-rendered, and the old line's file is
removed (`voice:check`: 4964 lines, 4964 files, exit 0).

I read the Dutch added since the review (phases 5 to 7): the shop's lines, the bus stop, the dawn card, the thirteen ending
captions, the power-up toasts, Springen and Bukken. Verdicts:
- **"De vlag kan uit."** Right, and the right register: the set phrase for "there is something to celebrate", after the Dutch
  custom of hanging out the flag (for a diploma, a birthday). In the game it is also literal (the flag power-up), which is the
  joke. I could not find a dictionary page for the exact phrase online; the closest sources are the verb *vlaggen* / *de vlag
  uitsteken* ("put the flags out", WordReference: https://jann.wordreference.com/ennl/flagging) and press usage of "De vlag mag
  uit" (https://www.bnnvara.nl/joop/artikelen/de-vlag-mag-uit). Van Dale under *vlag* is the place to confirm it. Kept.
- **"Niemand deed er aardig over."** (ending, the waiter): `ergens [bijvoeglijk naamwoord] over doen` is the productive pattern
  (moeilijk, raar, normaal, aardig erover doen), and it repeats intro panel 8 ("Iedereen deed er zo aardig over.") on purpose.
  Kept.
- **"Dat voelde ik op mijn klompen aan."** The idiom is *iets op zijn klompen aanvoelen*; past tense and *mijn* are right. Kept.
- "Gelukkig had ik nog een stroopwafel.", "Aan de kant.", "De honden ruiken iets.", "Geen spiekbriefje voor deze.", "Betaald. Er
  gebeurde niets.", "Terug bij de halte.", "Nog steeds niet bevestigd.", "Rustig aan.", "Klompen aan.", "Eerst koffie.",
  "Springen.", "Bukken.", and the other ending captions: natural Netherlands Dutch, no change.

## Numbers

**Tests.** `npm test`: version check, validate (0 errors, 0 warnings, the audits, `tsc`) and 215 unit tests pass.

**Seeded rides** (`node qa/ride.mjs 1,75`, SwiftShader, seed 1), identical to main field for field in the table:

| Level | result | delivered | right | lamp left | lowest | game s |
|---|---|---|---|---|---|---|
| 1 | home | 20/20 | 20 | 97.2 | 82.3 | 279.6 |
| 75 | home | 20/20 | 25 | 60.8 | 56.7 | 304.3 |

The night sounds take no `Math.random` (they have their own generator), the duck's camera dip is added on top of the chase
camera and taken off again, and How to play, the loading line and the HUD make no 3D object, so nothing moved.

**GPU** (`qa/dt/gpu-shot.mjs`, levels 1, 12, 58, 75, 123, WebGL, Intel, 1280x800): 0 errors, 59.7 to 60.2 fps, draw calls 552,
537, 301, 448, 478.

**Phone pass** (`flock /tmp/nachtrit-browser.lock node qa/dt/release-shots.mjs`, real GPU, 320x568, 375x667, 390x844, 430x932
with touch, and 1280x800): 0 checks failed, 0 page errors, most draw calls 505.
- Swipes through the game's own touch handlers at every phone width: left and right change lane, a tap on the right half steers
  right, up between forks jumps, down ducks, up inside a reading window is go and does not jump.
- The HUD row with a streak and a full bag: one row, no overlaps, at every width (at 320: lamp 8-98, wallet 103-161, home
  166-210, streak 215-266, sound 274-312).
- The first ride's hold message ("Ride through the lit sign. The bike waits. Swipe left or right.") sits below the signs and
  the card above them at every width (at 320 the signs are at y 265, the toast 447-488).
- Card text at least 16 px, task label 17 px. Help, shop and word book: no sideways scroll, every button 44 px or more (the close
  buttons were 38 px; now 44).
- Writing with the keyboard (the viewport cut to 308, 387, 470 and 582 px): the field is on screen above the keys and has focus.

**Intro** (`flock /tmp/nachtrit-browser.lock node qa/intro-sheet.mjs`, after the duck change): 28 frames, 0 failed. I looked at
the sheet: the rider is right in all 14 shots, seated in 9, the dogs only in 8 and 14.

## Frames (real GPU, looked at, every one)

`/home/santi/dutch-arcade-wt/release/qa/out/release/final/`, per size (`-320`, `-375`, `-390`, `-430`, `-1280`): `loading-`
(models held back), `title-`, `map-`, `help-`, `help-labels-`, `help-end-`, `shop-`, `book-`, `book-rules-`, `fork-` (a fork
card with its label), `ride-streak-bag-` (streak and a power-up working in the bag), `why-`, `end-`, `end-bottom-`, `hold-` (the
first ride's first fork), `duck-`, `write-` (the field with the keyboard). The intro sheet is
`/home/santi/dutch-arcade-wt/release/qa/out/release/intro/sheet.png`.

What I changed after looking: the toast ran into the bag pill at 320x568; the bag sat behind the card with the keyboard up; the
duck at 0.95 rad still showed his head above his shoulders from behind; "or" between keys looked like a key; the word book broke
"the / house" at 320 px (a missing space, also on main).

## What is open

- The ambience levels are measured, not heard: I have no speakers here. Santi's ears decide (see the checklist).
- No zombie groans (A5 lists them; the brief for this branch did not). Easy to add to `src/ambience.js` if wanted.
- The duck is clearer but still small at 320 px; the camera dip does most of the work.
- The bell's strokes are not the hour; they are a count per town.
- `qa/dt/release-shots.mjs` emulates the keyboard by shrinking the viewport; a real phone's keyboard is Santi's test.

## Checklist for Santi (his Chrome and his phone)

Serve the worktree (`python3 serve.py 8786` in `/home/santi/dutch-arcade-wt/release`) or the merged site, and hard-refresh once.

On Chrome (laptop):
1. Open http://localhost:8786/index.html in a fresh private window: the title shows "Loading the night." and a dimmed Start
   until the models are in. Press Start.
2. On the map, How to play: read it once. Turn Night sounds off and on.
3. Ride level 11 (`?unlock=1`, Gouda): do you hear wind, the freewheel when the bike slows at a fork, a bell in the first 12 s,
   and does the night go quiet under every Dutch line? Too loud, too soft, annoying? Say which.
4. A bar: ↓ or S. Does the duck read?
5. Level 75 to see Rotterdam's water and bell; level 123 for Amsterdam.

On the phone (390-ish):
1. Open the site, wait for Start, then "Add to Home Screen": the icon (mill, moon, lamp on the road) and full screen.
2. Ride level 1 as a new player (or a private tab): the first fork's "Ride through the lit sign." must not cover the signs.
3. Ride level 11: swipe left and right, swipe up between forks (jump), swipe down under a bar (duck), swipe up at a fork (go).
   Watch the top row with a streak of 3 or more: lamp, wallet, Home, streak, sound, none overlapping.
4. Mission card, "Signs or writing": choose writing. At a written gap tap the field: with the keyboard up, the card and the
   field must sit above the keys with the sign visible above.
5. Word book, Shop, How to play: everything reachable with a thumb, nothing cut off sideways.
6. Sound on the phone (the ring switch off): night sounds, and the voice over them.

## Decisions Santi should know about

- **Old save keys:** a write now removes `nachtrit.progress`, `.scores` and the flag keys (the save already holds them). A browser
  that still opens an old cached page sees no stars there. The live site mirrored them for one version, as BACKLOG A4 said.
- **Start waits for the models** (8 s at most). Before, Start worked at once and the intro could show the stand-in rider.
- **Night sounds are on by default**, at about 12 dB under the voice. One tap in How to play turns them off.
- **Delivered is labelled Home on a phone** (the full label did not fit beside the streak at 320 px).
- **The duck is deeper and the camera dips with it.** Seeded rides are unchanged; it only looks different.
- **180 old voice files deleted** (59.5 MB of voice left). Reversible with `git revert b42e417`.

## Files

New: `src/ambience.js`, `src/help.js`, `manifest.webmanifest`, `assets/icon/*.png`, `tools/icon/draw.js`, `tools/icon/build.mjs`,
`qa/dt/release-shots.mjs`. Changed: `index.html` (HUD row, loading line, How to play sheet, head links), `src/save.js`,
`src/state.js`, `src/models.js`, `src/loop.js`, `src/render.js`, `src/rider.js`, `src/flow.js`, `src/input.js`, `src/map.js`,
`src/book.js`, `src/learn.js`, `src/main.js`, `src/debug.js`, `qa/test/save.test.mjs`, `qa/test/learn.test.mjs`, `qa/run.mjs`,
`qa/fares-play.mjs`, `qa/dt/first-five.mjs`, `qa/dt/unlock-check.mjs`, `README.md`, `LEVELS.md`, `Opus 5.5 DT/HANDOVER.md`
(section 16), `Opus 5.5 DT/STATUS.md`. Removed: 180 files in `voice/`.
On GitHub after the push: https://github.com/SScleves/NachTrit/tree/dt/release
