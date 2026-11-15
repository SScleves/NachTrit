# Status: what is live, what is pending (15 November 2026, updated for phase 8)

Play: https://sscleves.github.io/NachTrit/ (hard-refresh once after a release; the version number is
in index.html as NR_VERSION). Santi is testing this week; the live site is frozen after the
reading-time change lands, until his feedback.

## Live now

- The world: atmosphere, composition, materials, cast, a look per town (13 towns), 3D intro (14 shots),
  3D title screen, 3D level cards, the diorama map of the real Netherlands with warm town scenes.
- Content: 130 levels in 13 towns, audited three times; the fourth audit (distractors a native could
  accept) fixed 29 items on 2 November.
- Fares and euros, the wallet, tips and refusals.
- The lamp and night: the scene darkens through a level, wisps are the fuel; capped so hard tiers get
  harder through speed and obstacles, not an impossible lamp.
- Voice: every Dutch line pre-rendered with neural Dutch voices (Maarten, Fenna), device voice as
  fallback.
- First five minutes: live start screen, eight-panel first-run intro with whole captions, town card
  with one highlighted next ride and finished places as stars, three-word mission card with
  pictograms, teaching forks (arrows, lane labels, glowing right sign) on a first ride, one-row HUD,
  lamp hint toast, the Endless night link.
- Cache versioning on every script.

## Landed on 11 November 2026 (NR_VERSION 36, tag v0.2-combined)

The combined branch `dt/all` is merged into `main` and live.
- New 3D models: the rider on the omafiets, two dogs, gabled houses, windmills, street props.
- Reading time: every fork keeps a reading budget at every tier.
- The go key: up arrow, W or swipe up ends the wait once the player has chosen.
- Clear forks: a task label per fork (nine types, Spelling included), the gap marked on the card.
- Content rewrite (`reports/dt-content-rewrite.md`): one thing per fork in every town (481 mixed forks to 0),
  wrong options are real Dutch except in Spelling forks (650 non-words to 0), V2 practice in every level from 11,
  short why lines. 104 new voice lines rendered. Audits run inside `npm run validate`.
- three.js 0.187. The WebGPU renderer is opt-in with `?renderer=webgpu` and stays parked.
- Fixed: pale strips beside the rider's head, the 03:00 alarm clock in the intro, dogs in the wrong intro
  scenes, the missing torso in the sofa scene, listen cards asking for the wrong voice file. The wheels tumble
  the old way on purpose.
- Phase 0 checks (`reports/dt-phase0.md`): reading boards no longer make the bike creep for minutes, the fork
  camera drops its speed pull-back so signs read where planned, the lamp retuned (level 75 with wisps finishes
  with about half a lamp; ignoring wisps dies from town 2 on, level 11 mostly survives), fork signs sit above
  the rider's head, ground mist costs 17 fewer draw calls. GPU run of 1, 12, 58, 75, 123 with 0 errors at
  59-60 fps; all 14 intro shots checked.

## On branch `dt/release`, waiting for the GPU check, the merge and Santi's own check (NR_VERSION 49)

Phase 8 (`reports/dt-release.md`). After Santi's check on his Chrome and phone: merge and tag `v1.0`.
- The phone: the top row (lamp, wallet, Home, streak, sound) fits from 320 to 430 px without overlap; the toast clears the bag;
  the bag moves up when the keyboard is out. The duck folds him flat and the camera dips with him. A slow GPU loses pixel ratio
  before it loses the bloom. A home-screen manifest and an icon drawn in code.
- A loading line on first open; Start waits for the models (8 s at most).
- Night sounds, synthesised: wind, water, a church bell per town, the freewheel; under every Dutch line they drop by 12 dB more.
  Off in How to play (`save.settings.ambience`).
- How to play on the map: keys or swipes, the task labels in colour, the lamp, the word book, the shop, the bag, sound settings.
- The word book shows how often a word was written right. README.md and LEVELS.md rewritten.
- The old save keys are no longer written (still read). 180 unused voice files removed; `voice:check` exits 0.
- Seeded rides of 1 and 75 identical to main; 215 unit tests; 0 failed checks on the GPU at 320, 375, 390, 430 and 1280.

## On branch `dt/moves`, waiting for the GPU check and merge (NR_VERSION 48)

Phase 7, moves and hazards (`reports/dt-moves.md`). Up is go inside a fork's reading window and under the why card, a jump
everywhere else; down, S or swipe down ducks. Low barriers to jump and bars to duck under from tier 1 (bars from tier 2),
cars in a lane from tier 5, four power-ups found on the road (tulip, clogs, coffee, flag) in the shop's one bag pill. Each
sits in a short stretch of its own after a delivery's forks; nothing new may touch a reading window (unit tested, checked
in `qa/ride.mjs`). The lamp holds on those stretches. Levels 1 and 75 deliver 20/20 with the same right answers as main,
L1's lamp to the decimal; rides are 12 to 30 s longer. Reading time unchanged on 1, 75, 99, 123. Not built: the
word-learned card, canal edges, trams.

## On branch `dt/shop`, waiting for the GPU check and merge (NR_VERSION 45)

Phase 5 item 4, the shop (`reports/dt-shop.md`), the five items Santi approved on 15 November.
- Every fare a ride earns goes into a saved purse. The night shop on the map sells a stroopwafel (half a lamp when it would
  go out), a louder bell (the next dead one in your lane steps aside), dog treats (wisps in the lane beside you drift to
  you for a ride), a crib note (H or a tap at a fork shows the rule; that answer does not count as known) and the one-cent
  Tikkie (paid once, nothing happens). Prices follow the furthest town reached: a clean ride buys about one item.
- What you own rides along, one of each a ride, shown in a bag pill; used only when needed.
- A ride carrying nothing is identical to main (levels 1 and 75, field by field).
## On branch `dt/ending-build`, waiting for the GPU check and merge (NR_VERSION 45)

Phase 5 item 3, the Amsterdam ending as Santi decided it on 15 Nov (`reports/dt-ending-build.md`, text in `STORY.md`).
- Thirteen 3D panels at dawn (draft A, the tourist's "Een beetje." after the bridge, the dogs having to go out before the
  title). He opens the grammar book and gets to page two: the plural, one rule, eleven exceptions.
- Plays once, before the end card, the first time level 130 is delivered; Escape skips it; the map then has "Watch the
  ending". The panel with the Tikkie reads the shop's `tikkie` flag when the shop lands. `?ending=N` plays it from panel N.
- Seeded rides of levels 1 and 75 unchanged; the intro sheet passes; draw calls under 300.
## On branch `dt/typing`, waiting for the GPU check and merge (NR_VERSION 45)

Phase 6, writing mode (`reports/dt-typing.md`).
- On the mission card, "Signs or writing": steer (default), write the Spelling forms, also de/het and words already known,
  or every one-word gap. The card's gap becomes a text field; Enter sends and rides on, Esc gives up. One sign over the road
  shows what he wrote.
- The matcher (`src/match.js`, 74 test cases): case, space, final punctuation and the kind of apostrophe do not count; a
  missing accent or trema, or y for ij, is a typo (counts, shown with the mark, one box); anything else is wrong, with the
  differing letters marked on the why card. A clean written answer moves the item two boxes.
- Writing progress is in the save (`settings.write`, written stars, times written per item); the paste code stays readable
  both ways. With writing off, the seeded rides of levels 1 and 75 are identical to main.
- Two-word gaps and whole sentences are not written yet. Speaking is out (IDEAS.md).

## On branch `dt/payoff`, waiting for the GPU check and merge (NR_VERSION 44)

Phase 5 items 1, 2 and 5 (`reports/dt-payoff.md`). Items 3 (Amsterdam ending) and 4 (shop) wait for Santi.
- Words come back: a ride starts with two street lamps in three dead and the shop boards blank. A right answer sends its
  Dutch word up the street as a small golden glyph; the nearest dark lamp or blank board ahead catches and stays lit.
- The bus stop: a lit stop after half the deliveries. A dead lamp after it starts the ride again there, once, with half a
  lamp; that ride earns two stars at most.
- Town dawn: when every place in a town has three stars, its rides play at dawn (pale haze, every window lit, the dead with
  faces again, every lamp lit) with a card that leaves the rumour unconfirmed; the town glows on the map. `?dawn=gouda` shows it.
- Seeded rides of levels 1 and 75 are identical to main field by field; only the new `words` and `checkpoint` fields are added.

## On branch `dt/save`, waiting for the GPU check and merge (NR_VERSION 43)

Phase 4: save, learner model, word book, spaced review (`reports/dt-save.md`).
- One versioned save, `nachtrit.save`: stars, scores, flags, the voice setting, a ride counter, the learner model (one short
  array per item met) and the rules. The live site's old keys load without loss and are still written for one version.
- From the third ride on, up to a quarter of a level's forks are items due from earlier levels, weakest first, with the AGAIN
  tag, half fare and the quiet road. A miss on level 3 came back within two rides in the seeded test. First rides are
  unchanged to the frame (levels 1 and 75, 72 fields, 0 differ from main).
- The map's Word book: words with article, meaning, pictogram, town, speaker and strength, filtered by town and strength; the
  rules with the weakest three on top; save to a file or a paste code and load it on another device.
- Practice ride (the 20 weakest items, no stars, small fares) from the end card and the word book; a trophy ride per saved
  town (30 deliveries from all its items, no hints, double fares).

## On branch `dt/learning-core`, waiting for the GPU check and merge (NR_VERSION 40)

Phase 3a and 3d, the engine half of the learning core (`reports/dt-learning-core.md`).
- A wrong answer keeps the card up: what you rode struck out, the right form in its sentence, the why line, for the
  line's reading time (3 s or more). The bike crawls, the lamp holds, ↑ or W rides on.
- A missed item comes back 3 forks later with an AGAIN tag at half fare, on a quiet stretch where the lamp does not
  drain; missed twice, once more near the end; at most 6 a ride. Returns never count for stars or the delivery total.
- The end card lists the misses by rule, names the weakest rule in one line, and has a speaker button per item.
- A ride with no misses is unchanged to the frame (seeded rides of 1, 11, 58, 75, with and without wisps).

## On branch `dt/split`, waiting for the GPU check and merge (NR_VERSION 39)

Phase 2, the code split (`reports/dt-split.md`). No change a player can see.
- `index.html` went from 4,331 lines to 343. The engine is 30 modules in `src/` (`src/main.js` lists them in run order;
  HANDOVER.md section 10 has the map and the rules). Seeded rides of 1, 12 and 75 are identical before and after.
- The intro shots pose the rider through `W.rider` (`pose`, `show`, `showBike`, `showLamp`, `showDogs`, `coat`, `head`,
  `restore`) and no longer reach into the bike. The dogs are a property of a shot (`dogs: true`).
- The node render path has its own module (`src/render-nodes.js`) and stays opt-in.
- `npm run types`: `tsc` checks the data types and the pure modules, inside `npm run validate`.

## Landed on main: phase 1, the safety net (NR_VERSION 37 and 38)

Phase 1, the safety net (`reports/dt-tests.md`). No change a player can see.
- `npm test` (about 10 s, no browser) and CI on every push to `main` and `dt/*`, with a SwiftShader ride of 1 and 75.
- `qa/ride.mjs`: a seeded, step-driven ride that finishes on a busy machine. `qa/intro-sheet.mjs`: the 14 intro
  shots on the GPU with automatic checks.
- The pure rules (task labels, reading budget, lamp maths, level queue, voice file choice) moved from index.html to
  `src/*.js`, which the game imports and the unit tests share. Seeded rides give the same numbers before and after.
- Found by the new tests: levels 98 and 113 each had a reading that rode as a single sign; fixed in NR_VERSION 38
  (each now shows three signs).

## Pending

The plan and its order are in `PLAN.md` in this folder. In short: tests, the code split,
the learning core (missed items return, one thing per fork everywhere, real Dutch wrong options, a why
line that is seen), save with a word book and spaced review, the story payoff, writing mode, moves and
hazards, then phone, native-speaker review and release.

## How to give feedback (what helps most)

For each thing, say where (town, level, screen), what you expected, what happened, and on which
device (laptop Chrome, phone). Short notes are fine; a screenshot with the level name is better.
Things worth a look this week: is the first ride clear without reading anything; does reading time
feel fair at Rotterdam and later; does the voice sound right; does anything stutter on the laptop;
does the phone layout work; is the humour landing in the town cards and intros.
