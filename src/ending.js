// The Amsterdam ending (PLAN.md phase 5 item 3, STORY.md "Ending", decided 15 Nov 2026): thirteen panels after the last
// Amsterdam level, played through the intro's machinery (showIntro: captions, the spoken Dutch, a tap moves on, Escape skips).
// The shots are ending3d/ending.js (window.NREND), staged with the rider API and the intro's own sets (window.NRSET). It plays
// once, by itself, when level 130 is delivered for the first time, before the end card; after that the map has a link to watch
// it again. The save's flags keep that it was seen (ending: 1). Panel 8 reads the shop's flag (tikkie: the one-cent Tikkie paid
// off in the map shop), if there is one. ?ending=N plays it from panel N; ?ending=N&t=S holds panel N's shot at S seconds.
import { $ } from './engine.js?v=49';
import { flag, setFlag } from './state.js?v=49';
import { showIntro } from './intro.js?v=49';
import { cineBegin, cineTick, setCineFrozen } from './cine.js?v=49';
import { openMap } from './main.js?v=49';   // later modules, through the hub

const LAST = 130;   // De grachten, the last Amsterdam level
// the panels, English and Dutch (STORY.md has them with their stage lines). Draft A with B3 after A2 and B10 for A11.
// paid: the Tikkie was paid off in the map shop before he got home
function lines(paid) {
  return [
    { text: 'The last word was de hond. It was also the first.', nl: /* voice */ 'Het laatste woord was de hond. Het was ook het eerste.' },
    { text: 'By sunrise everyone was a person again. With the tourists you could not tell the difference.', nl: /* voice */ 'Bij zonsopgang was iedereen weer mens. Bij de toeristen zag je het verschil niet.' },
    { text: 'A tourist asked him if he spoke English. He said: a little.', nl: /* voice */ 'Een toerist vroeg of hij Engels sprak. Hij zei: een beetje.' },
    { text: 'He stopped at a terrace and ordered a coffee. In Dutch. Everyone waited to see.', nl: /* voice */ 'Hij stopte bij een terras en bestelde een koffie. In het Nederlands. Iedereen wachtte af.' },
    { text: 'The waiter answered in Dutch. Nobody switched. Nobody was nice about it. He did not know what to do with his face.', nl: /* voice */ 'De ober antwoordde in het Nederlands. Niemand schakelde over. Niemand deed er aardig over. Hij wist niet wat hij met zijn gezicht moest doen.' },
    { text: 'The woman at the next table was still taller than him. No language fixes that.', nl: /* voice */ 'De vrouw aan het tafeltje naast hem was nog steeds langer dan hij. Dat lost geen taal op.' },
    { text: 'Nobody ever found out what caused it. The mills turned the right way again, and nobody knew why that was either.', nl: /* voice */ 'Niemand is er ooit achter gekomen wat de oorzaak was. De molens draaiden weer de goede kant op, en waarom dat was, wist ook niemand.' },
    paid
      ? { text: 'At home his phone lay on the nightstand. The one-cent Tikkie was already paid. Nothing had happened.', nl: /* voice */ 'Thuis lag zijn telefoon op het nachtkastje. Het Tikkie van één cent was al betaald. Er was niets gebeurd.' }
      : { text: 'At home his phone lit up. The one-cent Tikkie was still open. He paid it. Nothing happened.', nl: /* voice */ 'Thuis lichtte zijn telefoon op. Het Tikkie van één cent stond nog open. Hij betaalde. Er gebeurde niets.' },
    { text: 'The dogs had understood him all along. Now he could say it in Dutch. For them it made no difference.', nl: /* voice */ 'De honden hadden hem altijd al begrepen. Nu kon hij het in het Nederlands zeggen. Voor hen maakte het geen verschil.' },
    { text: 'He took the grammar book off the shelf. The plastic came off. The price sticker did not.', nl: /* voice */ 'Hij pakte het grammaticaboek van de plank. Het plastic ging eraf. De prijssticker niet.' },
    { text: 'Page two: the plural. There is a rule. There are eleven exceptions.', nl: /* voice */ 'Pagina twee: het meervoud. Er is een regel. Er zijn elf uitzonderingen.' },
    { text: 'The dogs had to go out. That is also a sentence. It was the first one he learned.', nl: /* voice */ 'De honden moesten uit. Dat is ook een zin. Het was de eerste die hij leerde.' },
    { text: 'One man, one omafiets, three hundred and sixty words. Page two. Nachtrit.', nl: /* voice */ 'Eén man, één omafiets, driehonderdzestig woorden. Pagina twee. Nachtrit.' },
  ];
}
// the shop sets save.flags.tikkie when the Tikkie is paid off; before the shop exists the flag is simply not there
function tikkiePaid() { try { return Number(flag('tikkie')) > 0; } catch (e) { return false; } }
// if a shot cannot run, its panel shows this: a pale dawn sky over a dark street line (the intro's 192 x 108 painting space)
function dawnPainting(g) {
  const gr = g.createLinearGradient(0, 0, 0, 108); gr.addColorStop(0, '#6f7c88'); gr.addColorStop(1, '#c9c4b8');
  g.fillStyle = gr; g.fillRect(0, 0, 192, 108); g.fillStyle = '#2a2c30'; g.fillRect(0, 84, 192, 24);
  for (let i = 0; i < 8; i++) { g.fillStyle = '#3a3a40'; g.fillRect(i * 25, 54 + (i * 7) % 14, 22, 32); g.fillStyle = '#e0b45a'; g.fillRect(i * 25 + 8, 66 + (i * 7) % 14, 4, 5); }
}
function endingPanels() {
  const paid = tikkiePaid(), E = window.NREND || [];
  return lines(paid).map((p, i) => {
    const s = E[i], cine = typeof s === 'function' ? s({ paid }) : s || null;
    return { text: p.text, nl: p.nl, draw: dawnPainting, nr: false, cine };
  });
}
// the map's link to watch it again, once it has been seen
function endingButton() { const b = $('endingbtn'); if (b) b.style.display = flag('ending') ? '' : 'none'; }
function playEnding(then, from) {
  setFlag('ending', 1); endingButton();
  for (const id of ['start', 'map', 'summary']) $(id).style.display = 'none';
  showIntro(then, endingPanels(), false, from || 0);
}
// it plays by itself once: the first time the last Amsterdam level is delivered with a star
function endingDue(lv, stars) { return !!lv && lv.id === LAST && stars > 0 && !flag('ending'); }
// ?ending=N plays from panel N; with &t=S it stages panel N's shot, steps it to S seconds and holds that frame (as ?cine=N&t=S)
function endingDebug(n, t) {
  const panels = endingPanels(), i = Math.max(0, Math.min(panels.length - 1, (parseInt(n, 10) || 1) - 1));
  if (t == null) return playEnding(openMap, i);
  for (const id of ['start', 'map']) $(id).style.display = 'none';
  const p = panels[i]; $('intro').style.display = 'flex'; $('pixframe').style.display = 'none';
  $('pixtext').textContent = p.text; $('pixnl').textContent = p.nl; $('pixnl').style.opacity = 1;
  if (p.cine && cineBegin(p.cine)) { const T = parseFloat(t) || 0; for (let k = 0; k < Math.round(T * 60); k++) cineTick(1 / 60); setCineFrozen(true); }
}
$('endingbtn').onclick = () => playEnding(openMap);
endingButton();

export { endingButton, endingDebug, endingDue, playEnding };
