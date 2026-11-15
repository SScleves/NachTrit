# The shop (phase 5 item 4), branch `dt/shop`, 15 November 2026

Santi approved five items on 15 Nov 2026 and asked for things that improve the game itself. All five are built, on
`dt/shop` from main at NR_VERSION 44, now NR_VERSION 45. Not pushed; waiting for the GPU check and merge.

## What the player sees

- **The night shop** is a button on the map (`Shop · € 95,00`, the purse in the label). It opens a sheet like the word
  book: the purse, one line on how prices work, and one row per item with its icon, the Dutch name, one English line, how
  many you own, and a price button. Mouse, keyboard (the first affordable button has focus, up and down move, Enter buys,
  Escape closes) and thumb (46 px buttons, full screen on a phone). Buttons you cannot afford are dimmed and say how much
  you are short.
- **The bag** is one HUD pill. It shows one icon per item carried: dim once spent, glowing while it works (the treats).
  At a fork that has a crib note the pill pulses and the crib icon carries a small `H` (`tap` on a phone). On phones the
  bag sits bottom right above the lane bar, where the thumb is; the full HUD row has no room for it at 390 px.
- **The end card** adds one line: what went into the purse, the purse now, and what was used.

## The items

| Item | Dutch name | What it does | Spoken line |
|---|---|---|---|
| Stroopwafel | Een stroopwafel | When the lamp would reach 0 he eats it: lamp to 50. Before the bus stop's restart. Not after three wrong in a row (that death is the learning rule, not the lamp). | Gelukkig had ik nog een stroopwafel. |
| Louder bell | Een hardere bel | The next dead one in the bike's lane within 7 m hears it and walks 2.2 m out of the lane. No hit, no lamp lost, no € 4,50 Tikkie. Fences do not hear bells. | Aan de kant. |
| Dog treats | Hondenkoekjes | For the rest of the ride a wisp in the lane beside the bike drifts to it over the last 12 m and is caught. Spent at the first such wisp. | De honden ruiken iets. (not spoken over a fork's voice) |
| Crib note | Een spiekbriefje | Once a ride, at a fork's reading window, H or a tap on the bag shows the rule on the card, in gold, in the why line's place. Its words add 0.35 s each to that fork's reading budget. | Toast only on a fork without one: Geen spiekbriefje voor deze. |
| The one-cent Tikkie | Het Tikkie van één cent | Asks once ("€ 448,00 for a Tikkie of one cent. Press again to pay."), then sets `save.flags.tikkie = 1`. The row then reads PAID and "Betaald. Er gebeurde niets. / Paid. Nothing happened." | Betaald. Er gebeurde niets. |

Carrying: everything owned rides along, at most one of each a ride, and is taken out of the save only when it is used
(written at once, so closing the page mid-ride keeps the count right). Practice, trophy and endless rides carry too. A
restart at the bus stop keeps the bag as it was.

### The crib note and the learner model

- A right answer given with the crib note: the rule tally counts it as seen, not right; the item is noted with the new
  `noteSeen` (seen +1, last ride, the box stays where it was, never right on the first try). A wrong answer with it is a
  wrong answer. Stars, fares and deliveries count as usual (the crib was paid for).
- A spaced-review fork answered with it shows `crib` as its result (`S.due`).

**What it shows (decided and tested).** I checked all 5,128 forks of the content (`qa/test/items.test.mjs` walks them every
`npm test`). Most why lines name the answer:
- Every word, look and listen fork and most readings have a gloss, `de hond = the dog`. A gloss has no rule in it, only the
  answer, so those forks have **no crib note** (2,255 word, 386 look, 429 listen, 358 reading forks). The bag does not
  light up there.
- A why line that names none of the fork's options is shown whole (361 grammar forks, 337 readings), for example
  "Like tengo frío, you have it cold: ik heb het koud. Having a cold is verkouden zijn."
- Otherwise the **rule part only**: the line is cut into clauses at a full stop, colon, semicolon or ", so", and every
  clause that names **any** option as a whole word (any case; a hyphen ends a word, so `het-word` names `het`) is left out.
  Any option, not only the right one: with two options "is is for hij and zij" gives the answer away. What is left must be
  three words or more. 1,708 grammar forks get a rule part, for example:
  - `Two dogs, plural: zijn.` -> `Two dogs, plural.`
  - `ik heb. hebben is irregular: ik heb, jij hebt, hij heeft.` -> `hebben is irregular.`
  - `Morgen takes slot 1, so the verb comes second: ga ik.` -> `Morgen takes slot 1, so the verb comes second.`
  - `raam is a het-word: het raam.` -> no crib note.
- Coverage: 2,069 of 2,710 grammar forks (76 %), 56 of 236 de/het forks, 359 of 717 readings, 0 vocabulary forks.
- The test asserts no crib text names any option of its fork, none contains `=`, none is under three words.

Some rule parts make a fork easy ("Don't have to is niet hoeven te." for hoeft / moet / mag). That is the why line's own
content and the reason a cribbed answer does not count as known.

## Money: the purse

The wallet was a per-ride score (`S.cents`, reset each ride, feeding `S.score`). It stays exactly that. I added a saved
balance, `save.purse` (cents): `showSummary` adds the ride's `S.cents` to it, home or not (the money was paid on the way;
a bus-stop restart has already taken back what was earned after the stop). The shop spends the purse. Existing players
start with an empty purse; I did not convert old best scores into money.

## Prices, from the fare table

A ride's worth at a tier is a clean 20-delivery ride of one-fork fares plus the tips:
`rideWorth(t) = 20 x fareFor(one fork, t) + floor(20 / 3) x 100`, with `fareFor = max(200, 150 + 50 t)` cents
(`fares.js`). Tier 1: 20 x 200 + 600 = € 46,00; tier 7: € 106,00; tier 13: € 166,00.
Check against the game: a clean seeded L1 earns € 43,50, L75 (tier 7) € 98,00; the fare table's mean clean ride per town
runs € 40,80 (Alblasserdam) to € 184,69 (Amsterdam).

Each item costs a share `k` of a ride's worth at **the furthest town the player has opened**, rounded to 50 cents, so a
clean ride buys about one consumable in any town and the price does not fall behind the fares:

| Item | k | Tier 1 | Tier 2 | Tier 7 | Tier 13 |
|---|---|---|---|---|---|
| Een stroopwafel | 1.0 | € 46,00 | € 56,00 | € 106,00 | € 166,00 |
| Hondenkoekjes | 0.8 | € 37,00 | € 45,00 | € 85,00 | € 133,00 |
| Een hardere bel | 0.6 | € 27,50 | € 33,50 | € 63,50 | € 99,50 |
| Een spiekbriefje | 0.5 | € 23,00 | € 28,00 | € 53,00 | € 83,00 |
| Het Tikkie van één cent | 8 (a town of eight places) | € 368,00 | € 448,00 | € 848,00 | € 1328,00 |

The stroopwafel is dearest because it saves a ride outright; the crib note cheapest because it is the learning item and
costs the player the box. A player can own at most 9 of each. Prices rise when a new town opens, so savings buy less; that
is deliberate (one ride is always about one item) but Santi may prefer fixed prices (open question 1).

## The save

- `save.purse` (whole cents >= 0, else 0) and `save.inv` (item id -> whole count > 0, at most 99; any id that looks like
  one is kept, so phase 7's power-ups can join; junk dropped) in `normalize`. The Tikkie is `save.flags.tikkie`, a flag
  with no old key.
- The file export carries both (it is the save). The paste code appends the purse and the bag after the items; a code made
  before this version ends there and loads with an empty purse and bag (tested by cutting those bytes off a new code), and
  an older page reading a new code stops before them.
- Tests: `qa/test/save.test.mjs` (normalising, a reload, old codes; the veteran save now has a purse, a bag and the
  Tikkie flag, and the file and code round trips restore them), `qa/test/items.test.mjs` (prices, buying, the bag, each
  item's numbers, the crib note over the whole content, `noteSeen`, the item text).

## Ride numbers

`node qa/ride.mjs 1,75` (SwiftShader, seed 1), always-right bot.

**Nothing carried** (NR_VERSION 45), compared with main field by field: identical; the only differences are the save's
stored bytes (+22, the two new fields).

| Run | L1 | L75 |
|---|---|---|
| main / no items | home 20/20, 20 right, lamp 97.2, lowest 82.3, 267.6 s, € 43,50 | home 20/20, 25 right, lamp 63.9, lowest 59.8, 279 s, € 98,00 |
| `--carry stroop,bell,treats,crib` | home 20/20, 20 right, lamp 88.7, lowest 82.3, 273.6 s; treats spent at 248 m (4 wisps from beside), crib at 580 m; stroopwafel and bell not needed | home 20/20, 25 right, lamp 55.9, lowest 51.8, 283.3 s; crib at 202 m; the rest not needed |

**Each item against the same ride without it:**

| Item | Without | With |
|---|---|---|
| Stroopwafel, `--die-after-stop` (lamp put out 40 m after the bus stop) | L1: restart at the stop, lamp left 64.4, ★★☆, 282.9 s. L75: restart, then dies 15/20 | L1: stroopwafel at 1008 m, no restart, lamp 74.5, 267.6 s, ★★☆ (lowest lamp 0). L75: stroopwafel at 1068 m, home 20/20, lamp 15.5 |
| Stroopwafel, `--ignore` (bot ignores wisps) | L75 dies at 2025 m, 14/20 | L75: stroopwafel at 2025 m, home 20/20, lamp 48, ★★☆ |
| Bell, `--no-dodge` | L1: 2 dead hit, € 34,00, lamp 89.7 / 79.4. L75: 1 hit, lamp 38.6 / 34.4, ★★☆ | L1: bell at 254 m, 0 hit, 1 stepped aside, € 43,50, lamp 84.1 / 75.9. L75: bell at 1669 m, 0 hit, lamp 48.5 / 44.4, ★★★ |
| Dog treats, `--ignore` | L1: 52 wisps, lamp 67.2 / 59.9. L75: 35 wisps, dies 14/20 | L1: 101 wisps (49 from the lane beside), lamp 97.2 / 82.3. L75: 62 wisps (23 beside), home 20/20, lamp 43.9 / 39.8 |
| Dog treats, collecting bot | L1 96 wisps, L75 72 | L1 101 (4 beside, lamp already near full: same end numbers), L75 72 (0 beside: the bot always rides into a wisp's lane) |
| Crib note | L1 267.6 s, lamp 97.2 | L1: crib on "Ik heb het koud." at 580 m, 273.6 s, lamp 88.7; noted as seen `[1,1,0,1]` (box 1, seen 1, right 0). L75: crib on "Vandaag vervelen de honden zich weer." ("Vandaag takes slot 1, so the verb comes second, then de honden."), 283.3 s, lamp 55.9; noted `[1,1,0,1]` |

The crib's longer reading costs lamp (the bike slows for the extra words): that is its price in the ride. A ride saved by
the stroopwafel touches lamp 0, so it earns two stars at most through the existing lamp-never-below-40 rule, the same cap
as the bus stop.

Reading budget: forks keep their full budget; the crib only adds to the one fork it is used on. No item places anything
on the road.

## Screenshots (real GPU, Chrome headless=new on ANGLE GL)

`flock /tmp/nachtrit-browser.lock node qa/dt/shop-shots.mjs --out <dir>` at 1280x800 and 390x844 (touch): the map's shop
button, the shop, a purchase (keyboard on desktop, a tap on the phone), the Tikkie paid (and kept after a reload, Escape
closes), then level 1 stepped and seeded with all four items: the bag pill, the bag offering the crib note, the crib note
on the card after H (a tap on the bag on the phone), the dead stepping aside for the bell, the end card. Directory:
`qa/out/shop/final/` in the worktree. I looked at every frame. Draw calls in the ride frames: 466 to 504 at 1280x800, 437 to
467 at 390x844, all under 600.

## Dutch, reviewed (Claude, with sources)

- **spiekbriefje** and **spieken**: both in the Woordenlijst (spiekbriefje, het, noun; spieken, verb), checked through
  woordenlijst.org's lexicon service on 15 Nov.
- **stroopwafel**: Woordenlijst, de.
- **Hondenkoekjes**: my first name was *hondensnoepjes*, which the Woordenlijst does not list; *hondenkoekje* is listed
  (as is *hondenbrok*), so the item is **Hondenkoekjes**. The linking -en- follows the plural *honden* (Leidraad, tussenklank
  -e(n)-).
- **Een hardere bel**: "hard" for loud is normal Netherlands Dutch (harde muziek, de tv harder zetten); *luidere* is
  correct but stiff.
- **Het Tikkie van één cent**: *het Tikkie* as the content already uses it (L125, reviewed in `dt-dutch-review.md`);
  *één* with accents because the number is stressed (Woordenlijst/Taaladvies: accenttekens op één bij nadruk).
- **Aan de kant.** what a Dutch cyclist says to people in the bike lane, without the exclamation mark the house style drops.
- **Gelukkig had ik nog een stroopwafel.** / **De honden ruiken iets.** / **Betaald. Er gebeurde niets.** /
  **Geen spiekbriefje voor deze.** plain, correct word order (V2 in each main clause).
- No exclamation marks anywhere (tested). The four spoken lines went through `npm run voice` (one needed a second render
  pass after a NoAudioReceived from the service) and `npm run voice:check`: 4,906 lines, 0 without a file. The check also
  lists 180 files without a line; those were there before this branch.

## Files

New: `src/items.js`, `src/shop.js`, `qa/test/items.test.mjs`, `qa/dt/shop-shots.mjs`, four voice files.
Changed: `src/save.js` (purse, inv, the code), `src/learn.js` (`noteSeen`), `src/flow.js` (bag at reset, purse at the end
card, crib in `noteLearn`), `src/loop.js` (the stroopwafel, bell and treats hooks, the bag tick), `src/state.js`,
`src/hud.js` (the card's crib class), `src/map.js` (the shop button label, the map's keys stay off while the shop is open),
`src/main.js`, `index.html` (the pill, the button, the sheet, styles), `qa/ride.mjs` (`--carry`, `--no-dodge`, the `bag:`
line), `qa/lampbot.js` (`__noDodge`), `qa/test/save.test.mjs`.

## Open questions for Santi

1. Prices rise with the furthest open town (one clean ride is always about one item). Fixed prices instead? Then late
   towns buy four items a ride and the bag is always full.
2. Should old best scores seed the purse for players who already finished towns? Now everyone starts at € 0,00.
3. The stroopwafel does not save a death by three wrong in a row. Keep that?
4. The crib note gives no help on vocabulary forks (their why line is the answer). Fine, or should it show something else
   there (the first letter, say)?
5. At 390 px the streak pill already sits under the sound button on main; the bag moved out of the row to avoid making it
   worse, but the row itself needs the phone pass (phase 8).
