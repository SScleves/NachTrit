// Input: steering (arrow keys, A and D, swipes, taps, clicks), and up (up arrow, W, swipe up, the Go button on a phone) with two meanings (PLAN.md phase 7,
// src/moves.js upMeaning): inside a fork's reading window it is the go key that ends the reading wait, and under the why card it
// ends the card; between forks it jumps. Down (down arrow, S, swipe down) ducks, everywhere on the road.
import { $, clamp } from './engine.js?v=50';
import { renderer } from './render.js?v=50';
import { flag, LANE_X, S, setFlag } from './state.js?v=50';
import { card, endWhy, setToastT, toastT } from './hud.js?v=50';
import { DUCK, upMeaning } from './moves.js?v=50';
import './ambience.js?v=50';   // keeps the order the game's code runs in

// ---------- input ----------
function steer(dir) { if (S.mode !== 'ride') return; S.lane = clamp(S.lane + dir, 0, LANE_X.length - 1); }
// go: "I've chosen". The reading slow-down ends for this fork and the bike eases back to cruising speed; steering is not go
const TOUCH = matchMedia('(pointer: coarse)').matches;
function goKnown() { return flag('go') === 1; }
function goNow() {
  if (S.mode === 'ride' && S.whyT > 0) { endWhy(); return; }   // the why card is up: go ends it, the bike picks up speed
  const g = S.activeFork; if (S.mode !== 'ride' || !g || g.resolved || g.go) return;
  g.go = true; g.goEarly = g.legT < g.budget;   // answered before the budget ran out: a little extra lamp if it is right
  if (g.hold) { g.hold = false; if (S.held) { S.held = false; setToastT(Math.min(toastT, 1.2)); } }
  card.querySelector('.gohint').textContent = '';
  setFlag('go', 1);
}
// up: go inside a reading window or under the why card, a jump between forks
function upKey() {
  if (S.mode !== 'ride') return;
  const g = S.activeFork;
  if (upMeaning(S.whyT > 0, !!(g && !g.resolved)) === 'go') goNow(); else jump();
}
function jump() { if (S.mode !== 'ride' || S.jumpT >= 0) return; S.jumpT = 0; S.duckT = -1; }
// down: he ducks; held down (a second press while down) he stays down. Not in the air
function duck() { if (S.mode !== 'ride' || S.jumpT >= 0) return; S.duckT = S.duckT >= 0 && S.duckT <= DUCK.dur - DUCK.out ? Math.min(S.duckT, DUCK.in) : 0; }
const typing = () => { const a = document.activeElement; return !!(a && a.classList && a.classList.contains('wgap')); };   // writing mode's field has the keyboard
const inField = e => !!(e.target && e.target.classList && e.target.classList.contains('wgap'));   // writing mode's text field (src/writeui.js) keeps its keys
addEventListener('keydown', e => {
  if (inField(e)) return;
  if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { if (S.mode === 'ride') { upKey(); e.preventDefault(); } }
  else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { if (S.mode === 'ride') { duck(); e.preventDefault(); } }
  else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') steer(-1);
  else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') steer(1);
  else if ((e.key === ' ' || e.key === 'Enter') && (S.mode === 'start' || S.mode === 'cine') && $('start').style.display !== 'none' && $('map').style.display === 'none') { e.stopImmediatePropagation(); e.preventDefault(); $('go').click(); }   // cine: the title screen's 3D shot; the key must not also move the intro it opens past panel 1
});
// A finger on the picture. A swipe counts while the finger is still down, as soon as it has gone SWIPE px one way (nobody has
// to finish the stroke and lift first); a short flick counts when the finger lifts (FLICK px); a tap is a finger that hardly
// moved (under FLICK px, within 0.3 s) and steers toward the side it touched. A flick up that falls short is never a tap: it
// used to steer him off the sign he had just chosen. One action a finger.
const SWIPE = 28, FLICK = 16;
let touchX = null, touchY = 0, touchT = 0, lastTouch = -1e9;
function swiped(dx, dy, min) {
  const ax = Math.abs(dx), ay = Math.abs(dy);
  if (Math.max(ax, ay) < min) return false;
  if (ay > ax) { if (dy < 0) { if (typing()) goNow(); else upKey(); } else if (!typing()) duck(); }   // up: go, or a jump between forks (only go while the writing field has the keyboard); down: duck
  else steer(dx > 0 ? 1 : -1);
  return true;
}
addEventListener('touchstart', e => { lastTouch = performance.now(); if (inField(e)) { touchX = null; return; } touchX = e.touches[0].clientX; touchY = e.touches[0].clientY; touchT = performance.now(); }, { passive: true });
addEventListener('touchmove', e => {
  if (touchX == null) return;
  const t = e.touches[0]; if (swiped(t.clientX - touchX, t.clientY - touchY, SWIPE)) touchX = null;
}, { passive: true });
addEventListener('touchend', e => {
  lastTouch = performance.now();
  if (touchX == null) return;
  const dx = e.changedTouches[0].clientX - touchX, dy = e.changedTouches[0].clientY - touchY; const dt = performance.now() - touchT;
  if (!swiped(dx, dy, FLICK) && dt < 300 && S.mode === 'ride') steer(e.changedTouches[0].clientX < innerWidth / 2 ? -1 : 1);
  touchX = null;
}, { passive: true });
addEventListener('touchcancel', () => { touchX = null; }, { passive: true });
// The Go button (a touch screen only): up while a fork waits for him and he has not said go, and while the why card is up. A
// tap is the go key. Swiping up still works; the button is there because a thumb finds a button sooner than a stroke.
const goBtn = $('gobtn');
let goShown = false;
function goBtnTick() {
  if (!TOUCH || !goBtn) return;
  const g = S.activeFork, why = S.mode === 'ride' && S.whyT > 0;
  const on = why || (S.mode === 'ride' && !!g && g.armed && !g.resolved && !g.go && !g.write && !g.hold);   // not at the first gate's hold (steering lets it go), not at a written fork (the field sends)
  if (on !== goShown) { goShown = on; goBtn.classList.toggle('on', on); }
  if (on && goBtn.dataset.why !== (why ? '1' : '0')) { goBtn.dataset.why = why ? '1' : '0'; goBtn.textContent = why ? '▲ Ride on' : '▲ Go'; }
}
if (goBtn) {
  goBtn.addEventListener('touchstart', e => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); touchX = null; goNow(); goBtnTick(); });   // at the first touch, not when the finger lifts; and never a steer
  goBtn.addEventListener('touchend', e => { e.stopPropagation(); }, { passive: true });
  goBtn.addEventListener('mousedown', e => { e.stopPropagation(); goNow(); goBtnTick(); });
}
// a click on the picture steers, for a mouse. A phone sends a made-up mouse click after every tap as well: that one is not a
// second steer (it took him two lanes over, past the middle sign)
addEventListener('mousedown', e => { if (performance.now() - lastTouch < 1000) return; if (S.mode === 'ride' && e.target === renderer.domElement) steer(e.clientX < innerWidth / 2 ? -1 : 1); });

export { duck, goBtnTick, goKnown, goNow, jump, TOUCH, upKey };
