// The shop and the bag (PLAN.md phase 5 item 4): the night shop on the map, which spends the purse the rides fill; the bag pill
// in the HUD, which shows what this ride carries; and the four items at work on a ride: the stroopwafel (half a lamp when it
// would go out), the louder bell (the next dead one in the lane steps aside), the dog treats (wisps in the lane beside the bike
// drift in) and the crib note (H or a tap on the bag at a fork: the rule on the card, and the answer does not count as known).
// The rules and numbers are pure, in src/items.js. Nothing here draws a random number or makes a three.js object, so a ride
// that carries nothing is the same to the frame (qa/ride.mjs). src/loop.js and src/flow.js call in through the hub.
import { BAG, BELL, bellSide, carrying, clogsTake, cribSecs, cribText, itemOf, MAX_OWN, pickUp, powerTick, priceOf, SHOP_ITEMS, STROOP, stroopSaves, buy, TIMED } from './items.js?v=49';
import { $, FARES } from './engine.js?v=49';
import { LANE_X, persist, S, SAVE } from './state.js?v=49';
import { setFace } from './rider.js?v=49';
import { card, esc, say } from './hud.js?v=49';
import { audioCtx, initAudio } from './audio.js?v=49';
import { speak } from './speech.js?v=49';
import { TOUCH } from './input.js?v=49';
import { openMap, townOpen, towns } from './map.js?v=49';
import './book.js?v=49';   // keeps the order the game's code runs in

// ---------- the bag on a ride ----------
// S.carry (set in reset(), src/flow.js): item id -> 0 not carried, 1 ready, 2 spent, 3 working (the treats after their first
// wisp). S.itemLog: one line per use, for the end card and qa/ride.mjs. Spent means one fewer in the save, written at once.
function spend(id, state = 2, what = {}) {
  S.carry[id] = state; SAVE.inv[id] = Math.max(0, (SAVE.inv[id] || 0) - 1); if (!SAVE.inv[id]) delete SAVE.inv[id];
  persist(); S.itemLog.push(Object.assign({ id, at: Math.round(S.dist) }, what)); drawBag();
}
// the stroopwafel: called where the lamp would go out (src/loop.js), before the bus stop's restart. true: he ate it
function useStroop() {
  if (!S.carry || !stroopSaves(S.carry.stroop, S.wrongRow)) return false;
  S.lamp = STROOP.lamp; spend('stroop'); setFace('smug', 2);
  say('Gelukkig had ik nog een stroopwafel.', 'good', 'Half a lamp back.', 3); speak('Gelukkig had ik nog een stroopwafel.');
  return true;
}
// the bell: a dead one in the bike's lane within reach (src/loop.js checks bellRings). He steps aside off the lane, at walking
// pace, and stops counting as an obstacle
function ringBell(o) {
  o.aside = { dir: bellSide(o.lane, LANE_X.length, o.d), left: BELL.step }; o.lane = -1;
  spend('bell', 2, { obstacle: o.forkFence ? 'fence' : 'dead' }); ding();
  say('Aan de kant.', 'good', 'The bell. The dead stepped aside.', 1.8); speak('Aan de kant.');
}
function stepAside(o, dt) { const s = Math.min(o.aside.left, BELL.speed * dt); o.bx += o.aside.dir * s; o.aside.left -= s; }
// the treats: a wisp caught from the lane beside the bike. The first one spends them; they work for the rest of the ride
function treatsCaught() {
  S.treatsN = (S.treatsN || 0) + 1;
  if (S.carry.treats !== 1) return;
  spend('treats', 3);
  say('De honden ruiken iets.', 'good', 'The wisps drift toward the dogs tonight.', 2.2); if (!S.activeFork) speak('De honden ruiken iets.');
}
// the crib note at the fork that is up: its rule part (src/items.js cribText), cached on the gate
function cribFor(g) { if (g.crib == null) g.crib = cribText(g.fork.w, g.fork.o); return g.crib; }
function cribGate() { const g = S.activeFork; return S.mode === 'ride' && g && g.armed && !g.resolved && !g.go && !(S.whyT > 0) ? g : null; }
// H or a tap on the bag: the rule shows on the card, the reading budget grows by its words, and the answer is noted as seen
// only (src/flow.js noteLearn). true when it was used
function useCrib() {
  if (!S.carry || S.carry.crib !== 1) return false;
  const g = cribGate(); if (!g) return false;
  const t = cribFor(g); if (!t) { say('Geen spiekbriefje voor deze.', 'bad', 'This fork has no rule to crib: it only asks for a word.', 1.8); return false; }
  g.cribbed = true; g.fork.cribbed = true; if (g.fork.st) g.fork.st.crib = true;
  g.budget += cribSecs(t);
  card.querySelector('.whyline').textContent = '📝 ' + t; card.classList.add('crib');
  spend('crib', 2, { nl: g.fork.entry.nl, text: t });
  return true;
}
addEventListener('keydown', e => { if ((e.key === 'h' || e.key === 'H') && S.mode === 'ride') { useCrib(); e.preventDefault(); } });

// ---------- the power-ups (phase 7, BACKLOG A3; the rules in src/items.js) ----------
// Picked up on the road (src/loop.js): the clogs go into the bag and the save and wait for a hit; the tulip, the coffee and the
// flag work at once for their seconds (S.carryT), which the pill counts down. Nothing here draws a random number.
const PICK_LINE = {
  tulip: ['Rustig aan.', 'Slow motion between forks, 6 s.'],
  clogs: ['Klompen aan.', 'The next hit costs nothing.'],
  coffee: ['Eerst koffie.', 'The wisps in every lane come to you, 8 s.'],
  flag: ['De vlag kan uit.', 'Double fares for 20 s.'],
};
function takePower(id) {
  const r = pickUp(id, S.carry[id] || 0, S.carryT[id] || 0);
  S.carry[id] = r.state; S.carryT[id] = r.left;
  if (r.keep) { SAVE.inv[id] = Math.min(MAX_OWN, (SAVE.inv[id] || 0) + 1); persist(); }
  S.itemLog.push({ id, at: Math.round(S.dist), picked: true });
  const l = PICK_LINE[id]; if (l) say(l[0], 'good', l[1], 2);
  drawBag();
}
// the seconds of the timed ones run down; the tulip waits while a fork is up. At 0 the icon dims (used)
function powersTick(dt, atFork) {
  for (const id of TIMED) if (S.carry[id] === 3) { S.carryT[id] -= powerTick(id, dt, atFork); if (S.carryT[id] <= 0) { S.carryT[id] = 0; S.carry[id] = 2; } }
}
const working = id => S.carry && S.carry[id] === 3;
// a hit: the clogs take it when he has them (src/items.js clogsTake). true: nothing happens to him
function useClogs(kind) {
  if (!S.carry || !clogsTake(S.carry.clogs, kind)) return false;
  spend('clogs', 2, { obstacle: kind });
  say('Dat voelde ik op mijn klompen aan.', 'good', 'Saw that coming. The clogs took the hit.', 2.4);
  return true;
}

// the bag pill in the HUD: one icon per item carried, dim once spent, lit while it works, with the seconds left on a timed
// power-up; the crib note pulses with its key while a fork that has one is up
const BAG_ORDER = BAG;
let bagKey = '';
function drawBag() {
  const c = S.carry || {}, g = c.crib === 1 ? cribGate() : null, offer = !!(g && cribFor(g)), T = S.carryT || {};
  const secs = id => c[id] === 3 && T[id] > 0 ? Math.ceil(T[id]) : 0;
  const key = BAG_ORDER.map(id => (c[id] || 0) + ':' + secs(id)).join(',') + (offer ? 'o' : '');
  if (key === bagKey) return; bagKey = key;
  const pill = $('bagpill'); pill.hidden = !carrying(c);
  $('bag').innerHTML = BAG_ORDER.filter(id => c[id]).map(id => {
    const it = itemOf(id), st = c[id], on = id === 'crib' && offer, s = secs(id);
    const tip = `${it.nl}${st === 2 ? ' (used)' : st === 3 ? (s ? `, ${s} s left` : ' (working)') : ''}`;
    return `<i class="s${st}${on ? ' offer' : ''}" title="${esc(tip)}" aria-label="${esc(tip)}">${it.icon}${on ? `<b>${TOUCH ? 'tap' : 'H'}</b>` : s ? `<b class="t">${s}</b>` : ''}</i>`;
  }).join('');
  pill.classList.toggle('offer', offer);
}
// once a frame from src/loop.js: redraws only when something changed
function bagTick() { if (S.carry) drawBag(); }
function bagReset() { bagKey = ''; drawBag(); }
$('bagpill').addEventListener('click', e => { e.stopPropagation(); useCrib(); });
$('bagpill').addEventListener('touchend', e => { e.stopPropagation(); }, { passive: true });

// a bicycle bell, twice: two bright partials that ring out
function ding() {
  if (!audioCtx) return;
  const t0 = audioCtx.currentTime;
  for (const dt of [0, 0.16]) for (const [f, v] of [[2350, 0.08], [3520, 0.04]]) {
    const t = t0 + dt, o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    o.connect(g).connect(audioCtx.destination); o.start(t); o.stop(t + 0.75);
  }
}

// ---------- the shop on the map ----------
// prices follow the furthest town the player has opened (src/items.js priceOf)
function shopTier() { let t = 1; for (const x of towns()) if (townOpen(x)) t = Math.max(t, x.tier); return t; }
const price = id => priceOf(itemOf(id), shopTier(), FARES.fareFor);
function shopLabel() { $('shopbtn').textContent = `Shop · ${FARES.fmtEuro(SAVE.purse || 0)}`; }
let sure = '';   // the Tikkie asks once before it takes the money
function openShop() {
  initAudio(); sure = '';
  $('shop').style.display = 'flex'; drawShop(); msg('');
  const b = $('sh_list').querySelector('button:not([disabled])') || $('sh_close'); b.focus({ preventScroll: true });
}
function closeShop() { $('shop').style.display = 'none'; sure = ''; openMap(); }
function drawShop() {
  const tier = shopTier(), town = towns().filter(t => townOpen(t)).sort((a, b) => b.tier - a.tier)[0];
  $('sh_purse').innerHTML = `Purse <b>${FARES.fmtEuro(SAVE.purse || 0)}</b>`;
  $('sh_note').textContent = `Every fare you earn goes into the purse. Prices are what a ride pays in ${town ? town.name : 'the first town'}, the furthest town you have reached. What you own rides with you, one of each a ride, and is used only when it is needed.`;
  $('sh_list').innerHTML = SHOP_ITEMS.map(it => {
    const p = priceOf(it, tier, FARES.fareFor), have = SAVE.inv[it.id] || 0, paid = !!(it.once && it.flag && SAVE.flags[it.flag]);
    const full = !it.once && have >= MAX_OWN, short = (SAVE.purse || 0) < p;
    const btn = paid ? '<span class="paid">Paid</span>'
      : `<button class="btn buy${sure === it.id ? ' sure' : ''}" data-buy="${it.id}"${full || short ? ' disabled' : ''} aria-label="Buy ${esc(it.nl)} for ${FARES.fmtEuro(p)}">${sure === it.id ? 'Pay ' : ''}${FARES.fmtEuro(p)}</button>`;
    const sub = paid ? '<em>Betaald. Er gebeurde niets.</em> <small>Paid. Nothing happened.</small>'
      : `<small>${it.once ? 'Once' : have ? `You have ${have}` : 'You have none'}${full ? ', the most you can carry' : short ? ` · ${FARES.fmtEuro(p - (SAVE.purse || 0))} short` : ''}</small>`;
    return `<div class="si${paid ? ' done' : ''}"><span class="ic">${it.icon}</span><div class="st"><b>${esc(it.nl)}</b><span>${esc(it.en)}</span>${sub}</div>${btn}</div>`;
  }).join('');
  shopLabel();
}
function msg(t, bad) { $('sh_msg').textContent = t; $('sh_msg').className = bad ? 'bad' : ''; }
function onBuy(id) {
  const it = itemOf(id); if (!it) return;
  if (it.once && sure !== id) { sure = id; drawShop(); msg(`${FARES.fmtEuro(price(id))} for a Tikkie of one cent. Press again to pay.`); focusBuy(id); return; }
  const p = price(id), r = buy(SAVE, id, p); sure = '';
  if (!r.ok) { drawShop(); msg(r.why === 'short' ? 'Not enough in the purse.' : r.why === 'full' ? `You can own ${MAX_OWN} at most.` : 'Already paid.', true); return; }
  const ok = persist(); drawShop();
  if (it.once) { msg('Betaald. Er gebeurde niets.'); speak('Betaald. Er gebeurde niets.'); }
  else msg(`${it.nl}: ${FARES.fmtEuro(p)} out of the purse. You have ${SAVE.inv[id]}.${ok ? '' : ' This browser would not keep it (private window or full storage).'}`, !ok);
  focusBuy(id);
}
function focusBuy(id) { const b = $('sh_list').querySelector(`button[data-buy="${id}"]:not([disabled])`) || $('sh_list').querySelector('button:not([disabled])') || $('sh_close'); b.focus({ preventScroll: true }); }
$('shopbtn').onclick = openShop;
$('sh_close').onclick = closeShop;
$('sh_list').onclick = e => { const b = e.target.closest && e.target.closest('button[data-buy]'); if (b && !b.disabled) onBuy(b.dataset.buy); };
addEventListener('keydown', e => {
  if ($('shop').style.display === 'none') return;
  if (e.key === 'Escape') { closeShop(); e.preventDefault(); return; }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {   // up and down move between the buttons
    const bs = [...$('shop').querySelectorAll('button:not([disabled])')], i = bs.indexOf(document.activeElement);
    const n = bs[(i + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length]; if (n) n.focus(); e.preventDefault();
  }
});
shopLabel();
window.NRshop = { open: openShop, buy: onBuy, price, tier: shopTier, crib: useCrib };   // qa

export { bagReset, bagTick, closeShop, openShop, powersTick, ringBell, shopLabel, stepAside, takePower, treatsCaught, useClogs, useCrib, useStroop, working };
