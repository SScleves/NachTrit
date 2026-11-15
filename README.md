# Nachtrit

A horror-comedy lane runner that teaches Dutch. The mist took the language. One man on an omafiets, with two dogs, delivers the
dead through thirteen Dutch towns at night. Every passenger says in English what he wants to say; the Dutch on the card has a gap,
and the signs over the road carry the options. Ride through the right one. Every word said right brings a piece of the town back.

**Play it, no install:** https://sscleves.github.io/NachTrit/ (a phone or a computer browser; on a phone, "Add to Home Screen"
gives it its own icon and the whole screen).

**Every town open, to look around:** https://sscleves.github.io/NachTrit/?unlock=1 (the browser remembers it; `?unlock=0` locks
the towns again; stars and progress are not touched).

## How to play

- **Steer** with ← → (or A D), or swipe left and right on a phone. Ride through the sign that fills the gap.
- **Up** (↑, W, swipe up) is two things: at a fork, once you have chosen, it is go, and the bike stops waiting; between forks it
  jumps a low barrier. **Down** (↓, S, swipe down) ducks under a bar.
- **The label on the card** says what the fork asks, in its own colour: Which word, de or het, Meaning, Word order, Verb form, Past
  tense, Comparison, Listen, Spelling.
- **The lamp** is your light and the ride. It burns down through the night, a wrong answer costs a lot, three in a row put it out.
  Ride through the wisps to refill it.
- **A wrong answer** shows why, and the sentence comes back later in the ride, and on later rides until it sticks.
- **The map** has the word book (every word met, how well you know it, a practice ride of your weakest, save to a file or a code),
  the night shop (fares buy a stroopwafel, a louder bell, dog treats, a crib note, and a one-cent Tikkie), and **How to play**,
  which explains all of this in the game, with the sound settings.
- **Writing mode** (on the mission card, "Signs or writing"): type the gap instead of riding through it. Enter sends, Esc gives up.

Progress lives in your browser only. Nothing is sent anywhere. The word book's Save tab moves it to another device.

More: the towns, the levels and the rules of a ride in `LEVELS.md`; the story in `STORY.md`; the concept in `CONCEPT.md`.

## Run it locally

No build step: plain ES modules and classic scripts, three.js from a CDN.

    python3 serve.py 8765

then open http://localhost:8765/index.html on the laptop, or `http://<the laptop's address>:8765/index.html` on a phone on the
same network. `serve.py` tells the browser not to cache, so a reload always gets the current files. Useful addresses:
`?unlock=1` (every town open), `?map=1` (straight to the map), `?level=75` (straight into a level).

## Tests

    npm install      # once: playwright, typescript and the content tools
    npm test         # no browser: the version check, the content validator and audits, tsc, the unit tests

`node qa/ride.mjs 1,75` rides levels 1 and 75 in a headless browser, seeded and step by step, and prints a table (delivered,
right, lamp, time). `node qa/voice-check.mjs` checks that every Dutch line has its voice file and every file a line. The tools
that shoot frames on the real GPU are in `qa/dt/` (`release-shots.mjs`, `write-shots.mjs`, `moves-shots.mjs`, ...) and
`qa/intro-sheet.mjs`; run one at a time.

Before a release: `node qa/check-versions.mjs --bump` (every local script carries `?v=NR_VERSION`).

## Where the rest is

What is live and what is pending: `Opus 5.5 DT/STATUS.md`. The plan: `Opus 5.5 DT/PLAN.md`. The engine's rules and how the code
is laid out: `Opus 5.5 DT/HANDOVER.md`. How the game was built (stack, process, tools): `Opus 5.5 DT/HOW-IT-WAS-BUILT.md`.
Source: https://github.com/SScleves/NachTrit
