# Phase 5 item 3 on `dt/ending-build`: the Amsterdam ending (15 Nov 2026)

Branch `dt/ending-build` (https://github.com/SScleves/NachTrit/tree/dt/ending-build), worktree
`/home/santi/dutch-arcade-wt/ending-build`, cut from `main` at NR_VERSION 44, now NR_VERSION 45. Not pushed; `main` untouched.
Served for the checks at `http://127.0.0.1:8781/index.html`.

## What was built

Santi's decision of 15 Nov: draft A of `Opus 5.5 DT/drafts/ending-drafts.md`, with B3 (the tourist, "Een beetje.") right
after A2 and B10 (the dogs had to go out) in place of A11. That is thirteen panels. The final text, English and Dutch per
panel with a stage line, is in `STORY.md`, section "Ending (decided 15 Nov 2026)"
(`/home/santi/dutch-arcade-wt/ending-build/STORY.md`). The decisions table in `PLAN.md` says Done.

- **When it plays.** The first time level 130 (De grachten) is delivered with at least one star, the ending plays before the
  end card; when it finishes (or is skipped) the end card comes back as it was. After that it does not play by itself again.
  `levelDone` in `src/flow.js` asks `endingDue` and calls `playEnding`.
- **Skip and replay.** It runs through the intro's own player (`showIntro`), so a tap or Space moves on a panel and Escape
  (or the "skip" link) skips the rest, exactly as in the intro. Once seen, the map shows a "Watch the ending" button next to
  "Word book" (`#endingbtn` in `index.html`).
- **Save.** `save.flags.ending = 1` when it starts.
- **The shop's Tikkie.** Panel 8 reads `flag('tikkie')` inside a try, as a number (`tikkiePaid` in `src/ending.js`). With the
  flag set, the caption is "At home his phone lay on the nightstand. The one-cent Tikkie was already paid. Nothing had
  happened." / "Thuis lag zijn telefoon op het nachtkastje. Het Tikkie van één cent was al betaald. Er was niets gebeurd."
  and the phone wakes on the paid card with no hand. Without the flag (today, before the shop lands) it is A7 as drafted:
  his hand comes out from under the duvet, pays, the screen says betaald, nothing happens.
- **Debug.** `index.html?ending=N` plays from panel N; `?ending=N&t=S` holds panel N's shot at S seconds (as `?cine=N&t=S`).

### Files

- `src/ending.js` (new): the captions (each Dutch line marked `/* voice */`), the trigger, the map button, the debug entry.
  In `src/main.js` right after `cine.js`.
- `ending3d/ending.js` (new, loaded by `index.html` after the intro shots): the thirteen shots as `window.NREND`.
- `intro3d/shot-5.js`, `shot-6.js`, `shot-8.js`, `shot-10.js`: each is now a factory on `window.NRSET` (`bridge`, `bedroom`,
  `cafe`, `book`); the intro's shot is `make({})` and draws as before (the intro sheet passes). Ending options: the bridge
  without banner, confetti, eyes or flash (`mode 'dawn' | 'tourist'`); the café with Amsterdam, calm faces, a waiter, a tall
  woman, its own bubbles; the bedroom the morning after at 08:15 with paler walls, daylight through the window and the
  paid card; the book shut with the plastic beside it (`still`) or with page one turning over onto page two (`page: 2`).
  Shot 9 is wrapped unchanged.
- `src/cine.js`: `W.dawn()` (the set at dawn through `setDawn`, the sky repainted without moon or stars, undone at the shot's
  end) and `W.place(x)` (him and his dogs off the lanes, at a door). `src/loop.js` reads `S.cineX` for that, and waits for
  the models on `?ending`. `src/sky.js`: `paintSky` honours `moon: false` (the default still paints it).
- `src/map.js`: refreshes the button when the map opens. `intro3d/README.md`: `W.dawn`, `W.place`, the shared sets.
- `qa/dt/ending-shots.mjs` (new): every panel on the GPU at three times, draw calls and luma per frame, a contact sheet;
  `paid` shoots panel 8 with the flag set; `flow` rides level 130 with the always-right bot and checks the trigger.

### Rules kept

No new lights: the bedroom's daylight is the game's idle clue spot (as in shot 6), the lamp in panel 1 catches through
`PM.lampHead` and additive sprites, his coat at the door is a self-lit copy of `M.shirt` as the README offers. Dogs show only
in panels that say `dogs: true` (1, 4, 5, 6, 7, 12, 13); panels 9 to 11 use the sofa and table dogs of shots 9 and 10. No
exclamation marks. Bubbles only carry what is said. The only English bubble is the tourist's question.

## Panels

| # | Caption (EN) | Set | Bubbles |
|---|---|---|---|
| 1 | The last word was de hond. It was also the first. | Amsterdam gracht at dawn, own shot; "de hond" flies into a dark lantern beside him and it catches | |
| 2 | By sunrise everyone was a person again. With the tourists you could not tell the difference. | shot 5 bridge, `mode 'dawn'` | |
| 3 | A tourist asked him if he spoke English. He said: a little. | shot 5 bridge, `mode 'tourist'` | Sorry, do you speak English? / Een beetje. |
| 4 | He stopped at a terrace and ordered a coffee. In Dutch. Everyone waited to see. | shot 8 café in Amsterdam | Een koffie, graag. En een bakje water voor de honden. |
| 5 | The waiter answered in Dutch. Nobody switched. ... | shot 8, second beat | Komt eraan. Melk erbij? |
| 6 | The woman at the next table was still taller than him. No language fixes that. | shot 8, B standing, 1.25x | |
| 7 | Nobody ever found out what caused it. The mills turned the right way again ... | Kinderdijk dyke at dawn, own shot | |
| 8 | At home his phone lit up. ... He paid it. Nothing happened. (or the paid variant) | shot 6 bedroom, morning | |
| 9 | The dogs had understood him all along. ... | shot 9 front room, first beat, dawn outside | Braaf. |
| 10 | He took the grammar book off the shelf. The plastic came off. The price sticker did not. | shot 10, `still` | |
| 11 | Page two: the plural. There is a rule. There are eleven exceptions. | shot 10, `page: 2` | |
| 12 | The dogs had to go out. That is also a sentence. It was the first one he learned. | his front door, dike street (shots 6 and 12) | |
| 13 | One man, one omafiets, three hundred and sixty words. Page two. Nachtrit. | same street, bike against the house, crane up, NACHTRIT | |

Page two of the book: HOOFDSTUK 2, MEERVOUD, "Regel: het meervoud krijgt -en." "de fiets, de fietsen", then eleven
exceptions: kind – kinderen, ei – eieren, lam – lammeren, blad – bladeren, stad – steden, schip – schepen, lid – leden,
dag – dagen, weg – wegen, koe – koeien, museum – musea; a tally of eleven and "elf?" in red pencil; "Zie ook: het meervoud
op -s (blz. 3)."

## Numbers

- `npm test`: 107 of 107 pass (check-versions, validate, audits, types, unit).
- `node qa/ride.mjs 1,75`: unchanged from main. L1: home 20/20, 20 right, lamp 97.2, lowest 82.3, 267.6 s. L75: home 20/20,
  25 right, lamp 63.9, lowest 59.8, 279 s. Bus stop and words-back lines identical.
- Voice: `npm run voice` rendered 14 new lines (13 captions and the paid variant), `npm run voice:check`: 4916 lines, 0
  without a file, 0 browser hash mismatches (180 files without a line were there before).
- Draw calls per ending frame (whole frame, post passes included): see the table printed by the final run below; the
  highest measured during the passes was 264 (panel 13 when the crane shows the whole street). All under 600.
- GPU results of the final run (`qa/dt/ending-shots.mjs --times 1.5,3.6,6`): 43 rows, 0 failed, 0 page errors. Draw calls per
  frame 48 to 277 (highest: panel 2, the bridge, 277; panel 13 at the top of the crane, 271). The `flow` job rode L130 in
  362 s of game time to home, 24/24, two stars; the ending was up with the end card hidden, `flags.ending` went 0 to 1,
  Escape brought the end card back, and the map showed "Watch the ending".
- `node qa/intro-sheet.mjs`: 28 frames, 0 failed (all 14 intro shots, the four turned into factories included).

## Screenshots

`/home/santi/dutch-arcade-wt/ending-build/qa/out/ending/final/` (`e<N>-t<T>.png`, `e8-paid-t<T>.png`, `flow-*.png`,
`sheet.png`). Earlier passes r1 to r5 beside it show the fixes: the café's leftover intro bubbles in panel 6, the moon and
stars in the dawn sky, the rider out of frame on the dyke, the bubble over his face on the sofa, the plastic as a white
cloud, his lamp's spot burning a hot spot on his coat at the door, and the word flying out of frame in panel 1.
Intro regression sheet: `/home/santi/dutch-arcade-wt/ending-build/qa/out/intro-sheet/ending-check/sheet.png`.

## Dutch, reviewed by Claude

All Dutch is Netherlands Dutch at about B1. Points I weighed (from my own knowledge; I did not open the sites this session,
so these are where to look if Santi wants to check):
- "langer dan hij": the subject form after "dan" is the standard written form (taaladvies.net, "groter dan ik / groter dan
  mij"); "dan hem" would also be accepted in speech.
- "De honden moesten uit.": "de hond moet uit" (out for a walk) is everyday Netherlands Dutch; Van Dale gives it under "uit".
  Kept as drafted in B10.
- "Niemand schakelde over.": "overschakelen (op het Engels)", separable, past "schakelde over" (woordenlijst.org).
- "Niemand deed er aardig over.": the pattern "ergens moeilijk / aardig over doen"; it echoes the intro's "Iedereen was er zo
  aardig over" without repeating it. Kept as drafted.
- "prijssticker", "grammaticaboek", "nachtkastje": closed compounds (woordenlijst.org, the rule for samenstellingen).
- "het Tikkie": as in intro panel 6 ("het Tikkie van één cent").
- "Pagina twee": kept as drafted, because intro panel 10 says "Pagina één".
- Plurals on page two: all eleven are standard irregular or vowel-changing plurals (onzetaal.nl, "meervoud"); "musea" and
  "museums" are both correct, the book gives "musea".
- Bubbles: "Een koffie, graag." "Komt eraan. Melk erbij?" "Braaf." "Een beetje." are what a Dutch waiter, dog owner or rider
  says.

## Open issues

- Panel 6: the woman is taller (she has stood up, 1.25x), but she stands farther from the eye than he does, so on a laptop
  the difference reads through the caption more than through the picture. A closer two-shot would need her moved next to
  his bike in the café set.
- Panel 1: the word "de hond" reads in flight for about a second; the lantern it lands in is our own kit lantern, plainer
  than the Amsterdam street lamps round it.
- Panel 13: the omafiets and the dogs on the step are small and dark at the start of the crane; the title reads.
- Panel 12: he stands on his stoop as a mostly warm silhouette against the windows; readable, not bright.
- The ending autoplays only the first time L130 is delivered. A player who skipped it watches it from the map.
- The trigger needs at least one star on L130 ("completed"); a ride that comes home with 0 stars does not play it.
- Thirteen panels, one more than twelve: B3 added and B10 for A11 gives 13. Easy to drop one if Santi wants twelve.
- Not checked on a phone size; the shots use the intro's band framing, but only 1280 x 800 was shot.
- The GPU check on Santi's machine is still his.

## Exact test for Santi

1. Serve the worktree: `cd /home/santi/dutch-arcade-wt/ending-build && python3 serve.py 8781`.
2. `http://localhost:8781/index.html?ending=1` plays the whole ending (Space: next panel, Escape: skip). Then the map shows
   "Watch the ending".
3. The paid variant: in the console `s = JSON.parse(localStorage['nachtrit.save']); s.flags.tikkie = 1; localStorage['nachtrit.save'] = JSON.stringify(s)`, then reload `?ending=8`.
4. The real trigger: `?unlock=1`, ride Amsterdam's last place (L130) home with a star; the ending plays before the end card.
