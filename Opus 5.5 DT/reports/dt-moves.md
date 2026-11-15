# Moves and hazards (phase 7), branch `dt/moves`, 15 November 2026

Built on `dt/moves` from main 13a6334 (NR_VERSION 47), now NR_VERSION 48. Not pushed; waiting for the GPU check and merge.
Repo: https://github.com/SScleves/NachTrit (branch `dt/moves`).

## What the player gets

- **One up, two meanings** (the plan's default; Santi did not override it). Inside a fork's reading window (its gate is armed
  and not yet answered) and while the why card is up, up arrow, W and swipe up are the go key, as before. Everywhere else
  they jump. Down arrow, S and swipe down duck, everywhere on the road.
- **A low barrier** across the whole road (red and white, three amber lamps): jump it. **A bar** at head height on two posts
  (the drawbridge arm of BACKLOG A3, two red lamps): duck under it. Jumping into the bar is a hit. A hit costs 6 lamp,
  speed back to base and a stumble, with the key in the toast ("Au." / "↑ or W to jump the barrier."). The jump also clears
  a fence in a lane (it needs the top of the jump) and a puddle; the dead and carts cannot be jumped.
- **The first barrier and the first bar** of a ride come with a toast 2.5 s ahead, "Springen." and "Bukken.", until the player
  has cleared one of each once (save flags `jump` and `duck`).
- **Cars** from tier 5: a dark car in one lane, two headlights and their light on the road, driving at the bike once it is
  48 m ahead. Steer round it. It hits as an obstacle (10 lamp).
- **Four power-ups** as glowing pickups with icons drawn in code: a tulip (slow motion between forks, 6 s), clogs (the next
  hit costs nothing), a cup of coffee (wisps in every lane come to you, 8 s) and a flag (double fares, 20 s).
- **The bag pill** shows them with the shop's items, one pill, one inventory: a working power-up glows and carries its seconds
  left; the clogs wait in the bag (and in `save.inv`) until a hit, as the bell does.
- **The end card** adds "Found on the road: ..." and "Jumps and ducks: N of M clean."

## Rules that keep the reading budget sacred

- **Where the new things stand.** A filler between deliveries is short (one or two slots of the old obstacles and wisps, and
  the next fork's reading window reaches back into its end), so each new thing gets a short stretch of road of its own,
  inserted at the start of the filler, right after the last delivery's forks: a barrier or bar (12 + base speed metres long,
  the piece 8 + a quarter of the speed in), a car (26 + 0.6 x speed, parked at the stretch's far end, driving back toward the
  forks behind, never toward those ahead, and never past the stretch's start), or a power-up (12 m).
- **The planner's rule** (`src/moves.js` `windowOf`, `clearOf`; `src/plan.js` `keepClear`): nothing of a stretch may touch
  a reading window, which runs from where the gate arms (armD before the fork) less a guard of one second of road (30 m
  before a written fork, the writing tail) to just past the fork. Once the next delivery's gates stand, any piece that touches
  a window is taken off again. Unit tested (`qa/test/moves.test.mjs`) and checked live in `qa/ride.mjs` against every gate.
- **Language load does not scale; spawn rates do.** Per filler: barrier or bar 25 % at tier 1 (barriers only) rising to 56 %
  at tier 13, bars half of those from tier 3; cars 10 % at tier 5 to 20 %; power-ups 10 % to 16 %. Review road, the first
  ride's teaching forks and tier 1's first 220 m get none. A level with `obstacles: 'none'` gets none.
- **The lamp's balance stays.** The lamp holds on a stretch and its metres do not bring the dawn nearer (as on review road),
  and a stretch has no wisps of its own. Only a hit (6), the clogs, the coffee and the tulip change the lamp.
- **The tulip never slows a fork.** Slow motion works only with no gate armed and no why card; its seconds wait at a fork.
- **The why card** stops the bike 7 m short of a barrier, bar or car, as it stops short of the next fork: up ends the card,
  then up jumps.
- **Writing mode.** While the field has focus no key jumps or ducks (the field keeps every key, as before) and on a phone
  neither swipe jumps or ducks while the field has the keyboard (swipe up stays go there, as before).
- **No random draws taken.** Everything new comes from the ride's own generator (`S.moveRand`, seeded from the level and the
  save's ride counter) and is built inside `ownDraws`. With `?moves=0` (`qa/ride.mjs --moves-off`) the ride is main's to the
  number (checked on 1, 59, 75). With stretches the road is the same until the first stretch; after it the old obstacles
  and wisps are the same pieces in the same order, but update() also draws (the bend, his glances), so where they fall drifts.

## Numbers

`node qa/ride.mjs <levels>` (SwiftShader, seed 1, the bot always right, collecting, now jumping and ducking through the
game's own keys every 12 frames). Main from an export of 13a6334, same harness.

| Level | main: home, right, lamp left (lowest), game s | dt/moves: home, right, lamp left (lowest), game s | stretches | moves met |
|---|---|---|---|---|
| 1 | 20/20, 20, 97.2 (82.3), 267.6 | 20/20, 20, 97.2 (82.3), 279.6 | 6 | 6 barriers jumped |
| 75 | 20/20, 25, 63.9 (59.8), 279 | 20/20, 25, 60.8 (56.7), 304.3 | 17 | 6 jumped, 5 ducked, 4 cars passed, coffee |
| 11 | 20/20, 22, 45.9 (40.7), 257 | 20/20, 22, 75.3 (70.1), 271.5 | 11 | 4 jumped, 4 ducked, coffee, flag, clogs |
| 41 | 24/24, 24, 93.3 (78.5), 220.5 | 24/24, 24, 84.9 (73.4), 225.9 | 5 | 4 jumped, coffee |
| 58 | 20/20, 21, 77.6 (72.4), 257.6 | 20/20, 21, 75.4 (71.8), 277.6 | 12 | 3 jumped, 7 ducked, flag |
| 59 | 20/20, 24, 10.4 (5.5), 277 | 20/20, 24, 38.3 (38.3), 296.1 | 11 | 5 jumped, 3 ducked, tulip |
| 99 | 20/20, 27, 73.4 (68.9), 279.6 | 20/20, 27, 54.8 (50.4), 303.3 | 19 | 3 jumped, 10 ducked, clogs, flag |
| 123 | 24/24, 32, 49.7 (42.4), 330.9 | 24/24, 32, 86 (80.5), 358.8 | 24 (4 dropped) | 4 jumped, 6 ducked, flag, tulip |
| 130 | 24/24, 38, 65.3 (59.9), 351.1 | 24/24, 38, 51.2 (51.2), 378.2 | 20 (2 dropped) | 4 jumped, 8 ducked |

On every level and every run: 0 hits on barriers and bars by the bot, 0 pieces in a window, 0 moves or cars ahead inside an
armed window, 0 presses where up would have meant go.

**The differences, explained.**
- **Time** grows by the stretches: L1 +12 s (6 stretches of 23 m at 11 m/s), L75 +25 s (17). Delivered and right are the
  same everywhere: the language load does not change.
- **L1's lamp** is main's to the decimal: the lamp holds on stretches and tier 1 has nothing else new.
- **The other lamps** move both ways, by up to about 30. Two reasons. (1) After the first stretch the road drifts (the bend
  and glance draws fall elsewhere), and the lamp is very sensitive to which wisps line up with the bot: on main, seeds 2 and 3
  give L59 35.5 and 36.8 against 10.4 on seed 1. (2) The stretch after each delivery gives the bike room to reach the first
  wisps of the filler, which on main come 22 m after a fork while the bike is still in the answer lane: the bot catches more
  wisps (L11 107 against 71, L59 90 against 82, L123 81 against 67), plus what the coffee pulls in. Over seeds 1 to 3 on
  75 and 99 the two branches are level on average (main 63.9, 55.6, 50.3 and 73.4, 83.0, 82.6; dt/moves 60.8, 29.2, 58.5
  and 54.8, 70.5, 89.1).
- I first let the lamp drain on stretches like any road. That was a tax of about 3 lamp a stretch: L75 fell to 18 and died
  on seed 2. Holding the lamp there is the version above.
- **L130** ends in the Amsterdam ending, so the harness never sees the summary card on main either (it marks it FAIL in
  both); delivered 24/24 in both.
- **Without moves** (`--no-moves`, the bot never jumps or ducks) L75 dies at 16/20: 9 hits, one taken by found clogs. That is
  the stake.

**Lamp balance** (`flock /tmp/nachtrit-browser.lock node qa/dt/lamp-balance.mjs http://localhost:8785/index.html
1,11,41,58,59,75,99,123,130 collect --gpu`, unseeded): every level finishes, lowest lamps 82, 50, 77, 51, 68, 47, 73, 35,
50; no bus-stop restart. L130 reads "dies" with 24/24 delivered and lamp 61: the ending plays instead of the end card; main
reads the same (24/24, lamp 1). L123 shows two stars on main too.

**Reading time** (`qa/dt/reading-time.mjs <base> 1,75,99,123 --gpu`, main served from the export on 8786, this branch on
8785): 0 forks under budget on all four levels on both; least margin L1 0.9 s (main 1.0), L75 0.7 (0.7), L99 0.8 (0.8),
L123 0.7 (0.7). The script's ride is not seeded, so its fork rows differ run to run on main too; the acceptance holds. The
read bot now jumps and ducks as well (`NRmoveBot(20)`).

**Writing mode** (`qa/ride.mjs 1,75,99 --write 3 --typist mix`; the typist now also sends each letter as a keydown on the
field): 0 keys leaked from the field, 0 frames typing with a move or car before the fork being written, 0 in a window. 22 and
12 written gaps on 75 and 99, all sent before the gate. **The bag** (`--carry stroop,bell,treats,crib` on 1, 75, 99): all
zeros as well; the crib note and treats work as before beside the power-ups.

**Unit tests**: `npm test` passes (214 tests, 10 new in `qa/test/moves.test.mjs`, the bag tests updated for the clogs).

**Intro**: `flock /tmp/nachtrit-browser.lock node qa/intro-sheet.mjs`: 28 frames, 0 failed; I looked at the sheet, the rider
is right in all 14 shots (seated in 9, riding in 8 and 14, dogs only in 8 and 14).

**Draw calls** on the GPU at level 99 with every piece forced in turn: 481 to 561, most 561 (the flag stretch, desktop).
Each piece costs: barrier 3, bar 3, car 4, pickup 2.

## Frames (real GPU, headless Chrome on ANGLE GL)

`flock /tmp/nachtrit-browser.lock node qa/dt/moves-shots.mjs --out qa/out/moves/final` (level 99, `?stretches=` forces
every kind in turn). In `/home/santi/dutch-arcade-wt/moves/qa/out/moves/final/`: `hurdle-*`, `jump-*` (the bike at the top of
its jump over the barrier, dogs with him), `bar-*`, `duck-*`, `car-*`, `tulip-*`, `coffee-*`, `clogs-*`, `flag-*`,
`bag-coffee-390.png` and `bag-flag-390.png` (the pill: clogs ready, tulip and coffee used, flag with 20 s), and
`phone-writing-field.png`, for `desktop` (1280x800) and `390` (390x844 with touch). The script also swipes on the phone: up
between forks jumps, down ducks, up in a reading window is go and does not jump, and with the writing field focused
neither swipe does anything. I looked at them: the barrier and bar read from far off; the pickups were too small at 12 m
and are now 1.4 m icons; the duck is visible but small at phone size.

## The Dutch (reviewed by me; game text, Netherlands Dutch)

- "Springen." and "Bukken.": the infinitive as a command, standard for instructions ("Instappen", "Niet roken"). Team
  Taaladvies, gebiedende wijs: https://www.vlaanderen.be/taaladvies/taaladviezen/gebiedende-wijs-taalkundige-term; bukken is
  the plain word for ducking.
- "Rustig aan." (the tulip), "Eerst koffie." (the coffee), "Klompen aan." (the clogs): everyday phrases.
- "Dat voelde ik op mijn klompen aan." (the clogs take a hit): the idiom "iets op zijn klompen aanvoelen", to see something
  obvious coming; the possessive follows the subject. Wiktionary: https://en.wiktionary.org/wiki/op_zijn_klompen_aanvoelen
- "De vlag kan uit." (the flag): hanging out the flag is what Dutch households do for a reason to celebrate (exam results,
  birthdays). I am sure of the phrase but found no dictionary page online to cite; worth a check in Van Dale under "vlag".
- Names: Een tulp, Klompen, Een kop koffie, Een vlaggetje (in the style of Een stroopwafel, Hondenkoekjes).
- The new lines are toasts only. No voice files were rendered and nothing new is spoken, so no new requests.

## Voice for the flag (added after the first review)

Every amount a passenger can name while the flag works now has a rendered file: `flagAmounts` in `src/items.js` lists them
the way the game reaches them (fareFor at every tier and fork count and the flat fares, halfFare for a return, a trophy
ride's double, a written gap times 1.5 floored to 10 cents, payCents for each paying number of wrong forks, times 2, and the
same plus the euro handed over with "Klopt zo."), up to 73 euro. The batch also covers the few amounts over 30 euro a written
trophy ride reaches without the flag (up to 37 euro), which main did not render. 45 new passenger lines, rendered with
`npm run voice`; `voice:check`: 4965 lines, 0 without a file. It still lists 180 files without a line, as on main before
this branch (old lines nobody speaks any more); I left them. A unit test in `qa/test/moves.test.mjs` checks every such amount
has its line and file. The new on-screen lines (Springen, Bukken, the power-up toasts) are not spoken, so they have no files.

## What is still open

- **The word-learned card** (A3: the first right answer on a word item, gold word, pictogram, speaker) is not built. Phase 5's
  words coming back to lamps and shop signs already marks each right answer; two such moments may be one too many. Santi's
  call.
- **Canal edges** (A3: riding into the water on canal themes) are not built. They need a lane that ends for a stretch,
  which changes the road's look; I left it for a separate pass.
- **Trams** are not built; cars are.
- **Old hazards in windows.** The window rule covers everything new. The old filler's last slot can still put a dead one,
  a fence or wisps inside the next fork's window, as on main. Taking those off would draw nothing (they are made, then removed)
  but changes the lamp; not done without Santi.
- The tulip's slow motion does not slow the sky or the scenery's own animations, only the road.

## What Santi should try

Serve the worktree (`python3 serve.py 8785` in `/home/santi/dutch-arcade-wt/moves`) and open
http://localhost:8785/index.html?unlock=1&level=11 (a tier 2 street: barriers and bars). Between forks press ↑ or W over a
barrier, ↓ or S under a bar; at a fork ↑ is still go. For cars and every power-up: `?unlock=1&level=99`, or
`?unlock=1&level=99&stretches=hurdle,bar,car,tulip,clogs,coffee,flag` to see each in turn. On the phone: swipe up and down
between forks; with writing mode on (`&write=3`), tap the gap and swipe: nothing should jump.

## Files

New: `src/moves.js` (pure rules), `src/hazards.js` (the pieces), `qa/test/moves.test.mjs`, `qa/dt/moves-shots.mjs`.
Changed: `src/input.js` (up and down), `src/loop.js` (moves, cars, power-ups, collisions, the why card's stop), `src/plan.js`
(stretches, the window rule, `?moves=0`, `?stretches=`), `src/rider.js` (`rider.move(y, duck)`), `src/items.js` (power-ups
in `ITEMS`, `SHOP_ITEMS`, `KEPT`, `BAG`, `pickUp`), `src/shop.js` (the bag's timers, `takePower`, `useClogs`), `src/wallet.js`
(`fareNow`), `src/flow.js` (state, end card), `src/state.js` (night depth), `src/debug.js` (`NRmoveBot`, `NRmoves`),
`qa/ride.mjs`, `qa/lampbot.js`, `qa/readbot.js`, `qa/test/items.test.mjs`. On GitHub after the push:
https://github.com/SScleves/NachTrit/tree/dt/moves
