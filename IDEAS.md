# Ideas backlog (Fable's, so they survive a delegation we don't keep)

- **Fares.** Passengers pay in euros on delivery only for Dutch said right; wrong forks halve it;
  three wrong and they get off without paying with a dry line. Wallet in the HUD, Dutch amounts
  spoken aloud, tips on streaks, zombies charge €4,50. Score per level = deliveries, euros, lamp.
  (Brief in FARES-BRIEF.md; first attempt delegated to Opus on branch opus-fares.)
  Left out of the first fares pass (FARES-SPEC.md section 8): coins flying from the passenger to
  the wallet, a kassabon receipt tab on the summary, 'Duurste fout' (the mistake that cost most),
  a little price jitter per ride, the ghost who turns its back when it refuses to pay, and a
  lifetime bank across runs.
- **Upgrades bought with euros**: brighter lamp, a bell that pushes the follower back, a faster
  omafiets, a dog in the basket that barks at zombies.
- **Eigen place per town**: Urk's dress, Den Haag's politicians, Zeeland's dams, Texel's ferry.
- **Practice ride per town** built from the player's own logged mistakes.
- **Trophy ride** at the end of each town before the next opens, follower on the road.
- **Beyond the Netherlands**: same engine, a new outline, towns and content files.
- **Canal-house generator pass two**: shutters, cellar windows, bells, bike racks on the stoop.
- **Audio**: procedural wind, canal lapping, a church bell per town, the zombie's phone buzz.

## From Santi's "DORP" gameplay sheet (22 Oct 2026), queued for after fares lands

- Words as light: Dutch words float above the road as glowing gold lettering with a small line
  icon, reflected in the wet asphalt. Use the existing pictogram library (PICTO in index.html).
  The icon goes on the prompt card and the word-learned moment, never on the signs, so the player
  still has to read the Dutch to choose.
- A word-learned moment: the word large in gold, its icon, the English meaning, spoken aloud.
- A vocabulary book: every word delivered right is collected across runs; a long-term reward.
- Power-ups: tulip = slow motion for one fork, clogs = shield against one zombie hit (no Tikkie),
  coffee = magnet for wisps, Dutch flag = double euros for a short time.
- Jump and slide: fences and fallen bikes to jump, barriers to slide under (up and down keys,
  swipe up and down).
- Hazards in the big towns: trams and cars with two headlights, canal edges.
- No exclamation marks, even where the sheet has them.

## Speaking, left out of writing mode on purpose (15 Nov 2026, PLAN phase 6)

- Saying the answer aloud (the Web Speech API's recognition) is out of scope. Browser speech recognition is not reliable
  enough to judge a learner's Dutch: it guesses the nearest real word, so it would mark a wrong form right and a right
  form with an accent wrong, it needs a server in most browsers (Chrome sends the audio to Google), which breaks the
  game's rule that everything stays in the player's browser, and it does not run in Firefox. Writing mode gives the
  production practice; the neural voice files give the listening.
- If it comes back: only as practice that never judges (he says it, the game plays the right line back), and only with
  an on-device recogniser.
- Also for later in writing mode: whole sentences and two-word gaps (word order), which need a matcher that knows every
  order Dutch allows, and a writing-only practice ride from the word book.
