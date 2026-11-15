# Content brief for Nachtrit districts

You are writing the words, phrases and sentences for one district of Nachtrit, a horror arcade
runner that teaches Dutch. The player cycles through a haunted Dutch town at night. At forks the
road splits into signposts and the player steers through the right one. Every item you write
becomes a fork. Read this whole file before writing anything.

## Where things live

- `levels.js`: the level schema and district 1 (levels 1 to 5), the model for everything.
- `content/district<N>.js`: your output. It calls `window.defineLevels([...])` with five level objects.
- `LEVELS.md`: the full 40-level path and what each level covers. Your district's row is binding.
- The vault at https://github.com/SScleves/dutch-lessons is the player's own notes. Prefer its
  phrasing and its examples. Folders: `_site/situations/*` (phrases per situation with English and
  pronunciation), `_site/words` (858 words with chapter tags), `_site/maps/MOC *` (word lists:
  numbers, weather, time, feelings, free time, question words, prepositions), `Dutch Lessons/02 - Grammar`
  (the rule notes, each with a one-line rule and examples), `04 - Phrases & Scenarios`.
- The player: Santi, Spanish and English speaker, lives in Alblasserdam, works in tech (Dynatrace,
  standups, dashboards), plays golf, has a wife and two dogs, neighbours, borrels. Use that world.

## The level object

```js
{ id: 6, act: 2, name: 'De supermarkt', theme: 'shops', ...A1,   // spread the district preset, then override
  intro: 'One English line, dry and funny.', introNl: 'The same line in natural Dutch.',
  mission: { where: 'Where you ride.', carry: 'What you carry.', want: 'What the dead want from you there.' },
  obstacles: 'puddles' | 'light' | 'normal', filler: [26, 36], deliveries: 10,
  items: [ ... ] }
```

Presets (copy from `levels.js`): `A1` for districts 1 to 3. For later districts define the preset
in your file: lanes 3 from district 2 on, speed 12 to 16, forkSlow 0.3 to 0.5, hint 'letter' in
district 2 then none, lampDecay 0.45 to 0.8.

## Item kinds

Every item is one fork. Mix the kinds. Per level: 22 to 30 items, of which 3 to 5 `read`,
2 to 3 `listen`, 2 to 4 `look`, and from district 3 on at least 8 `build`.

```js
{ w: 'the bread', nl: 'het brood' }                      // word: English prompt, Dutch signs, article included
{ read: true, nl: 'Kan ik pinnen?', en: 'Can I pay by card?' }   // Dutch on a board, English signs
{ listen: true, nl: 'twintig', en: '20' }                 // the Dutch is spoken, Dutch signs (spelling)
{ look: true, prop: 'hond', nl: 'de hond', en: 'the dog' }        // a thing beside the road, Dutch signs
{ en: 'Can I pay by card?', parts: ['Kan ik', FK(['pinnen', 'pinnen?', 'te pinnen'], 0, 'modal', 'why line'), '?'] }  // build: gaps in a sentence
```

Build items: `parts` alternates fixed strings and forks. A fork is `FK(options, answerIndex, ruleId, why)`.
Options are 2 or 3. The why is one plain line in the voice of the vault's grammar notes, for example
"omdat sends every verb to the end". Rule ids come from `RULES` in `data.js` and `levels.js`
(v2, bijzin, aux, sep, modal, neg, diedat, imp, kof, perf, tmp, aanhet, fut, refl, soft, dehet, adj,
mag, al, cult, woord, getal, groet, zijn). Add a rule to `window.RULES` at the top of your file if
you need one, with `name` and `note` (the vault note it links to).

Look props available: hond, huis, fiets, kerk, boom, molen, brug, water, winkel, lamp, deur, tuin,
nummer (with `value: 7`). Ask for a new prop in a comment at the top of your file if the level
needs one, with a one-line description of what it looks like.

## Rules that are not negotiable

1. **Distractors are wrong Dutch.** If a native speaker could say it, it is not a distractor.
   "geen tijd" vs "niet tijd": fine. "ik ga morgen" vs "morgen ga ik": both correct, not allowed.
2. **Articles always.** Every noun is `de X` or `het X`. Never a bare noun as a word item.
3. **Stay inside the district's CEFR band.** Max words per sentence: district 1 and 2 five, district 3
   eight, 4 and 5 eight, 6 twelve, 7 and 8 sixteen. No grammar from a later district. The Duolingo
   progression in `LEVELS.md` and below is the fence.
4. **Every item is checkable in one glance.** No two options that differ only by punctuation.
5. **Replay.** About a fifth of each level's word items come from the two levels before it.
6. **Voice.** Intro and mission lines are dry, short, funny, in the register of the opening story:
   the mist came, everyone who spoke Dutch changed, they still split the bill, the women are still
   taller than him, the dogs always need a walk, the grammar book was never opened, no helmet.
   Dutch lines must be natural spoken Dutch, not textbook Dutch. No exclamation marks.
7. **No fiction about Dutch.** Prices in euros with a comma. Real shop names (Albert Heijn is fine).
   Spelling per the Groene Boekje.

## The curriculum fence per district

- District 2 De wijk (A1, 5 words max): shop phrases (supermarket, butcher, takeaway), numbers to
  100, de/het, polite phrases (alsjeblieft, alstublieft, dank u wel), days and months. Grammar: SVO
  present tense only, niet/geen allowed in reading forks only. Levels: 6 De supermarkt, 7 De slager,
  8 De of het, 9 Afhalen, 10 De kalender.
- District 3 Het dorp (A1 to A2, 8 words max): present tense conjugation of hebben, zijn, gaan,
  komen, doen, wonen, werken; question words (wie, wat, waar, wanneer, hoe, waarom) and directions;
  introductions with the first V2 inversions after a time word; niet vs geen; modal verbs with the
  infinitive at the end, including the moet niet / mag niet trap. Levels: 11 Werkwoorden,
  12 De weg kwijt, 13 Nieuwe mensen, 14 Niet of geen, 15 Mag ik?.
- District 4 Thuis en familie (A1 to A2, 8 words): family, colours, rooms and furniture,
  ordering in a restaurant and the pub, weather. Grammar as district 3 plus adjective -e.
- District 5 Het station (A2, 8 words): train, telling time and tickets, body and health, hobbies
  and free time, events. Plus possessives and object pronouns.
- District 6 Kantoor en baan (A2, 12 words): perfectum with hebben/zijn, 't kofschip, separable
  verbs in all positions, gaan/zullen future, time-manner-place, aan het.
- District 7 De lange nacht (B1, 16 words): omdat/als/dat sub-clauses, die/dat, imperfectum,
  reflexives, softeners.
- District 8 De stad (B1 to B2, 16 words): opinions, passive with worden, plusquamperfectum,
  idioms and particles (wel, eens, hoor, toch), er and pronominal adverbs.

## Output

One file, `content/district<N>.js`, starting with a comment listing any new props or rules you
need, then `window.defineLevels([...])` with the five levels in id order. No other output. Run
`node -e "require('./content/district<N>.js')"` is not possible (browser globals), so check the
syntax with `node --check content/district<N>.js` before you finish.


## Word limits are reading limits (2 Nov 2026)

`maxWords` in `window.TIER_PRESET` is how much a player can read at a fork, not a speed target. The
game gives every fork a reading budget from the words on its signs: 0.35 s per word over all options
plus 1.2 s to decide, at least 3 s and at most 7 s; listen and read items get 1.5 times that, de/het
and single-word items the 3 s minimum. At the fork the bike slows (`forkSlow` is now only the
ceiling) so the signs stay legible for that budget at the tier's speed, the card and the voice come
up before the signs are readable, and the stretch after a long sentence is longer. The game gets
harder with the tier between the forks (speed, obstacles, wisps, the lamp), never at the fork itself.

What this means when you write content:
- Short options read from further away. A sign shows one option on a board 2.1 m wide. Long words
  are first set narrower (down to 0.72 of their width), then smaller, and the text wraps; an option
  of seven words or more often gets a taller board with up to four lines. Measured over every fork
  option in the content (`node qa/dt/sign-reach.mjs`, 11 Nov 2026, median distance at which the
  letters become legible, 1280 x 800):

  | Words on one sign | Tier 1 (Alblasserdam, letters 1.3x) | Tiers 2 to 13 |
  |---|---|---|
  | 1 to 3 | 19.5 to 20.5 m | 13.5 to 14 m |
  | 4 | 19.5 m | 13.5 m |
  | 5 | 18.5 m | 11.5 m |
  | 6 | 17 m | 8.5 m |
  | 7 to 9 | (none in tier 1) | 7.5 m, so the bike nearly stops |

  14 m is the most the fork camera allows at tiers 2 and up, and 20.5 m at tier 1. A long single
  word (a compound) can drop to 4.5 to 9 m on its own. Reading boards (read items, a whole sentence
  over the road) become legible at about 7.5 m. These are the engine's prediction (`legDist`); the ridden check
  (`qa/dt/reading-time.mjs`) measures within a metre of it. Prefer gaps of one to three words; at four words
  the sign still reads from 13.5 m, from five words on it costs the player distance and time.
- The budget counts every option on screen, so long distractors cost as much time as a long answer.
- The `maxWords` limit stays a hard cap on the sentence.

## One thing per fork (11 Nov 2026)

The card asks, the signs answer, the player sets the pace. Each fork asks exactly one thing, and the card says which with a label. Do not mix word order and spelling in one fork: `werkte ik / ik werkte / werkde ik` is two forks, a "Past tense" fork (`werkte / werkde / werkt`) and a "Word order" fork (`werkte ik / ik werkte`). Level 75 is the prototype.

The engine derives the label from the fork (`taskOf` in index.html), in this order:

| Label | Colour | When |
|---|---|---|
| Word order | blue | every option has two or more words and all options are the same words in another order (any rule id); also rule ids v2, bijzin, tmp, sepbz, hoewel, indirect, cond |
| Past tense | orange | imp, kof, perf, plusq, aux |
| Verb form | purple | sep, modal, zou, fut, zullen, aanhet, presens, passief, gebod, omte, al, zijn, hebben, om |
| Comparison | pink | vergelijk |
| de or het | gold | de/het items (rule dehet) |
| Listen | teal | listen items |
| Meaning | cream | read items |
| Which word | green | word and look items, and every other rule id (woord, neg, diedat, refl, adj, bezit, obj, idioom, soft, er, ...) |
| Spelling | coral `#ff8a7a` | only with `task: 'spell'` on the fork (never derived from a rule id) |

Override per fork with `task` on the fork object (`{ o, a, r, w, task: 'order' }`) or per item (`task` on a build or read item). Ids: `order`, `past`, `verb`, `comp`, `dehet`, `listen`, `meaning`, `word`, `spell`. An unknown id shows "Which word". `FK` takes the task as a fifth argument: `FK(['werkte', 'werkde'], 0, 'kof', 'why', 'spell')`. Signs carry only the missing piece; the card shows the full sentence with the gap marked, so keep the fixed parts of the sentence in `parts`.

## Tier fences for towns 7 to 13 (added 23 Oct 2026; word limits are in `window.TIER_PRESET`)

Each tier includes everything below it. A tier may drill only what it introduces, but earlier
grammar returns in builds as review.

- Tier 7, Rotterdam, A2 to B1, 12 words: the imperfectum of regular verbs ('t kofschip: werkte, woonde) and
  the common irregulars (was, had, ging, kwam, deed, zag, kocht, sprak, liep), the perfectum as review,
  reflexive verbs (zich wassen, zich voelen, zich herinneren, zich vergissen), zou plus infinitive for polite
  requests, comparatives and superlatives. No sub-clauses with the verb at the end yet.
- Tier 8, Urk, B1, 14 words: sub-clauses with the verb at the end after omdat, dat, als, toen, terwijl,
  voordat; want, maar, dus keep V2; the main clause after a sub-clause starts with its verb.
- Tier 9, Texel, B1, 14 words: relative clauses with die and dat (het schaap dat ...), te plus infinitive
  (om te), conditionals with als ... dan and zou, er as place and quantity, pronominal adverbs (erop, ermee).
- Tier 10, Groningen, B1, 16 words: opinions and arguments (ik vind dat, volgens mij, hoewel, ondanks),
  the future with zullen for probability, separable verbs in sub-clauses (omdat hij vroeg opstaat),
  diminutives and their het-article, the adjective -e in all cases.
- Tier 11, Maastricht, B1 to B2, 16 words: the passive with worden and zijn plus participle (het huis wordt
  verbouwd), the plusquamperfectum (had gewerkt, was gegaan), indirect speech (hij zei dat ...), words with
  dialect colour marked as such.
- Tier 12, Nijmegen, B1 to B2, 16 words: idioms and modal particles (wel, eens, maar, hoor, toch, even, nou),
  compound nouns, formal register (u, geachte, hoogachtend), the Vierdaagse: history and dates.
- Tier 13, Amsterdam, B1 to B2, 18 words: everything, the hardest reading forks (subtle meaning pairs), long
  builds with two or three forks, tourist and local registers, numbers and prices, directions in the city.
  The Wallen level is dry and funny and stays clean: neon, alleys, tourists, bollards, the Oude Kerk, nothing explicit.
- The `eigen` place of each town is its own thing: Rotterdam De haven; Urk De vloot en de klederdracht; Texel
  De veerboot en de schapen; Groningen De Martinitoren; Maastricht Het Vrijthof; Nijmegen De Vierdaagse;
  Amsterdam De Wallen. Ground it in the town's entry in `content/towns.js` (landmarks, words, joke).
- Ids: Rotterdam 75 to 82, Urk 83 to 90, Texel 91 to 98, Groningen 99 to 106, Maastricht 107 to 114,
  Nijmegen 115 to 122, Amsterdam 123 to 130, in the place order thuis, winkels, eten, station, werk, sport,
  mensen, eigen.

## Spelling forks, real wrong options, short why lines (11 Nov 2026, PLAN 3b, 3c, 3d.3, 3e)

**Spelling** is the ninth label. It is the only fork where a wrong option may be a form that does not exist.

- A Spelling fork asks for the written form of one word and nothing else: d or t ('t kofschip, wordt,
  snijdt, kost not kostt), open and closed syllables (broden not brooden, groter not grooter), the
  plural and diminutive spelling (pizza's, broodjes), compound linking letters (stadscentrum), ei or
  ij and similar. Every wrong option is the same word misspelled. `[werkte | werkde]` is a Spelling
  fork; `[werkte | werkde | werkt]` is not, because werkt is a real tense contrast. Mark it with
  `task: 'spell'` (fifth argument of `FK`), whatever the rule id.
- How a form is built is not spelling. An invented participle or a regularised strong verb (geverbouwd,
  koopte, gegaand, slaapten, graager, tweetig) is never a wrong option. Use a real Dutch form that is
  wrong in the sentence instead: kocht / koopt / gekocht, verbouwd / verbouwde / verbouwen.
- A wrong option outside a Spelling fork must be a real Dutch word, and it must not be acceptable in
  the sentence (the October rule).
- One thing per fork: the wrong options differ from the answer in one dimension only (word order, form
  of the same word, word choice, or spelling). Where a sentence asks two things, split it into two
  forks or narrow the options. The verb-second drill is a two-option word-order fork
  (`[krijg ik | ik krijg]`), with the verb form fixed.
- Signs carry at most three words.
- The why line is one plain English sentence of at most 18 words that names the rule in the learner's
  terms ("After a time word the verb comes second, so ik moves behind it."). The validator warns above
  18 words.
- Threads: from Gouda on, every level has at least three verb-second forks after a fronted word, and
  at least three de/het forks on nouns met in earlier levels. Build them from words of earlier levels.

`npm run validate` enforces these with the audits in `qa/` (0 mixed forks, 0 non-words outside a
Spelling fork, the thread minimums).

## Writing mode and `accept` (15 Nov 2026, PLAN phase 6)

In writing mode the player types the gap instead of riding through a sign (`src/write.js` says which forks, `src/match.js`
judges what he typed). Nothing in the content has to change for it: the right option is the form he must write. Write
content so that the right form is the only spelling a native would accept in the gap. Where Dutch allows a second
spelling (oké and okee), list it:

```js
{ w: 'okay', nl: 'oké', accept: ['okee'] }                                   // word, look, listen, de/het items: on the item
{ en: 'Okay.', parts: [{ o: ['Oké', 'Ok'], a: 0, r: 'woord', w: 'why line', accept: ['Okee'] }, '.'] }   // build items: on the fork
```

`accept` is a list of strings, never one of the fork's wrong options (the validator refuses that) and never on a reading.
The matcher already ignores case, space, final punctuation and the kind of apostrophe, and treats a missing accent, trema
or y for ij as a typo (counted, shown with the mark), so do not list those. Gaps of two or more words are not written yet.
