// How to play (PLAN.md phase 8 item 5): one screen from the map. The keys and the swipes (steer, go, jump, duck, the crib
// note, writing mode's Enter and Esc), the task labels in their own colours (from src/tasks.js, so a new label shows up here),
// the lamp, the word book, the shop and the bag (from src/items.js), and the two sound settings: the Dutch voice and the night
// sounds (src/ambience.js, save.settings.ambience). Nothing here is random or three.js.
import { TASKS } from './tasks.js?v=50';
import { ITEMS, SHOP_ITEMS } from './items.js?v=50';
import { $ } from './engine.js?v=50';
import { S } from './state.js?v=50';
import { esc } from './hud.js?v=50';
import { initAudio } from './audio.js?v=50';
import { ambienceOn, setAmbience } from './ambience.js?v=50';
import { TOUCH } from './input.js?v=50';
import { openMap } from './map.js?v=50';
import './shop.js?v=50';   // keeps the order the game's code runs in

// what each task label asks, in the order a player meets them
const TASK_LINES = {
  word: 'Which word fits the sentence.', dehet: 'The article: de or het.', meaning: 'Read the Dutch, ride through what it means.',
  order: 'The same words in another order. Pick the right one.', verb: 'The form of the verb that fits.', past: 'The past form of the verb.',
  comp: 'Bigger, the biggest, as big as.', listen: 'Hear the passenger, ride through what was said.', spell: 'The one way it is written.',
};
const KEYS = [
  ['Change lane', '← →  or  A D', 'Swipe left or right, or tap a side'],
  ['Go: at a fork, once you have chosen, the bike stops waiting', '↑  or  W', 'Tap Go, or swipe up'],
  ['Jump a low barrier, between forks', '↑  or  W', 'Swipe up'],
  ['Duck under a bar', '↓  or  S', 'Swipe down'],
  ['Ride on after a wrong answer', '↑  or  W', 'Tap Ride on, or swipe up'],
  ['Crib note at a fork, if you carry one', 'H', 'Tap the bag'],
  ['Writing mode: send what you wrote, and ride on', 'Enter', 'Tap the gap, then Go on the keyboard'],
  ['Writing mode: give up on this gap', 'Esc', 'Swipe up'],
  ['Close a screen, skip the intro', 'Esc', '✕ at the top'],
];
const kbd = s => s.split('  ').map(k => k === 'or' ? '<span class="or">or</span>' : `<kbd>${esc(k)}</kbd>`).join(' ');
function draw() {
  const keys = KEYS.map(([what, k, t]) => `<tr><th>${esc(what)}</th><td class="k">${TOUCH ? esc(t) : kbd(k)}</td></tr>`).join('');
  const tasks = Object.keys(TASK_LINES).map(id => `<li><span class="tl" style="color:${TASKS[id].color}">${esc(TASKS[id].label)}</span> ${esc(TASK_LINES[id])}</li>`).join('');
  const item = it => `<li><span class="hi">${it.icon}</span><b>${esc(it.nl)}</b> ${esc(it.en)}</li>`;
  $('h_body').innerHTML = `
    <p class="lead">Cycle home through the night with the dead on the back of your bike. A passenger says in English what he wants to say; the Dutch on the card has a gap. Ride through the sign that fills it. Deliver them all and you are home.</p>
    <h3>${TOUCH ? 'Swipes' : 'Keys'}</h3>
    <table class="hk">${keys}</table>
    <p class="note">Up means go while a fork is waiting for you, and jump everywhere else. ${TOUCH ? 'On a keyboard: arrow keys, or W A S D, and H.' : 'On a phone: swipes, and a tap on the bag.'}</p>
    <h3>The label on the card</h3>
    <p class="note">Every fork says what it asks, in its own colour.</p>
    <ul class="ht">${tasks}</ul>
    <p class="note"><span class="tag">again</span> A sentence you missed comes back later in the ride, or on a later ride when it is due. It pays half and costs no lamp.</p>
    <h3>The lamp</h3>
    <p>It is the bar at the top left, and the ride. It burns down as the night goes on. A right answer gives a little back, more on a streak; a wrong one costs a lot, and three wrong in a row put it out. The small lights on the road are wisps: ride through them to refill it. A barrier, a bar or a car you hit costs lamp too. Halfway there is a bus stop: if the lamp goes out after it, you start again there once, for two stars at most.</p>
    <h3>The word book</h3>
    <p>Every word you meet, with its article, its meaning, the town and how well you know it (five dots). A word you got wrong comes back until it sticks. The Rules tab shows the rules you miss most. Practice ride: your weakest twenty in one ride. Save: your progress as a file or a code, to carry on on another device.</p>
    <h3>The shop and the bag</h3>
    <p>Every fare goes into the purse. The night shop on the map sells:</p>
    <ul class="hi-l">${SHOP_ITEMS.map(item).join('')}</ul>
    <p>On the road between forks you may find:</p>
    <ul class="hi-l">${ITEMS.filter(i => i.road).map(item).join('')}</ul>
    <p class="note">What you carry shows in the bag pill${TOUCH ? ' at the bottom right' : ''}: one of each a ride, used only when it is needed. A working power-up glows and counts its seconds.</p>
    <h3>Sound</h3>
    <div class="hs"><button class="btn ghost" id="h_voice"></button><button class="btn ghost" id="h_amb"></button></div>`;
  soundLabels();
}
function soundLabels() {
  const v = $('h_voice'), a = $('h_amb'); if (!v) return;
  v.textContent = `Dutch voice: ${S.voice ? 'on' : 'off'}`; v.setAttribute('aria-pressed', String(!!S.voice));
  a.textContent = `Night sounds: ${ambienceOn() ? 'on' : 'off'}`; a.setAttribute('aria-pressed', String(ambienceOn()));
}
function openHelp() {
  initAudio();
  for (const id of ['summary', 'mission', 'book', 'shop']) $(id).style.display = 'none';
  $('help').style.display = 'flex'; draw(); $('h_scroll').scrollTop = 0; $('h_close').focus({ preventScroll: true });
}
function closeHelp() { $('help').style.display = 'none'; openMap(); }
$('helpbtn').onclick = openHelp;
$('h_close').onclick = closeHelp;
$('h_body').onclick = e => {
  const b = e.target.closest && e.target.closest('button'); if (!b) return;
  if (b.id === 'h_voice') $('snd').click();   // the HUD's button: it keeps the save and the icon in step
  else if (b.id === 'h_amb') setAmbience(!ambienceOn());
  soundLabels();
};
addEventListener('keydown', e => { if (e.key === 'Escape' && $('help').style.display !== 'none') { closeHelp(); e.preventDefault(); } });
window.NRhelp = { open: openHelp };   // qa

export { closeHelp, openHelp };
