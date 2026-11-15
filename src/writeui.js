// Writing mode on screen (PLAN.md phase 6, BACKLOG A2): the text field in the card's gap, sending it, and keeping the card,
// the field and the sign readable on a phone with the soft keyboard open. The rules (which forks, the matcher) are pure, in
// src/write.js and src/match.js; the verdict is src/flow.js resolveFork; the card markup is src/hud.js (gap, WSLOT).
// Keys: Enter (or the phone's Go key) sends what he wrote and is the go key of a written fork: the bike stops waiting. Escape
// gives up the gap (it counts as wrong, the bike rides on). While the field has focus no key steers or goes (src/input.js lets
// the field have them); once sent, the field lets go and the arrows steer again. Every lane rides through a written fork.
import { clean } from './match.js?v=44';
import { ownDraws } from './payoff.js?v=44';
import { camera, postSize, renderer } from './render.js?v=44';
import { labelTexture } from './signs.js?v=44';
import { S, SAVE } from './state.js?v=44';
import { card } from './hud.js?v=44';
import { TOUCH } from './input.js?v=44';

const gateOf = f => { for (const o of S.objs) if (o.type === 'gate' && o.gate.fork === f) return o.gate; return null; };
let hints = 0, hintRide = null;
// the card of a written fork is up: wire its field. Called by forkCard and the look card (src/hud.js, src/loop.js)
function writeCard(f) {
  const el = card.querySelector('input.wgap'); if (!el) return;
  el.value = f.typed || ''; fitWidth(el); el.__fork = f;   // __fork: the qa typist (qa/ride.mjs --write) finds the fork from the field
  if (f.sent) { el.disabled = true; return; }
  el.oninput = () => { f.typed = el.value; fitWidth(el); };
  el.onkeydown = e => {
    e.stopPropagation();   // the field has every key: none of them steers or goes (src/input.js checks too)
    if (e.key === 'Enter') { e.preventDefault(); send(f, false); }
    else if (e.key === 'Escape') { e.preventDefault(); send(f, true); }
  };
  if (hintRide !== S.objs) { hintRide = S.objs; hints = 0; }   // a new ride: the hint again, for the first three written gaps
  if (hints < 3) { hints++; card.querySelector('.gohint').textContent = TOUCH ? 'Tap the gap and write the missing Dutch. Go rides on.' : 'Write the missing Dutch. Enter rides on, Esc gives up.'; }
  if (!TOUCH) el.focus({ preventScroll: true });   // a phone opens its keyboard only on a tap
  else el.placeholder = 'tap';
}
// the field grows with what he types, from a short gap
function fitWidth(el) { el.style.width = Math.max(4, [...el.value].length + 1.5) + 'ch'; }
// he sent it (Enter), or gave up (Escape): the bike stops waiting, his answer goes up on the sign, the field lets go of the keys
function send(f, giveUp) {
  if (f.sent) return;
  if (giveUp) f.typed = '';
  else if (!clean(f.typed)) return;   // Enter on an empty gap does nothing
  f.sent = true;
  const el = card.querySelector('input.wgap'); if (el) { el.blur(); el.disabled = true; }
  card.querySelector('.gohint').textContent = '';
  const g = gateOf(f); if (!g) return;
  relabel(g, giveUp ? '?' : clean(f.typed));
  if (S.activeFork === g && !g.go) { g.go = true; g.goEarly = g.legT < g.budget; }   // not armed yet (the passenger's card): the gate goes when it arms (src/loop.js)
}
// the sign shows what he wrote; it turns green or red at the gate as every sign does
function relabel(g, text) {
  const p = g.posts[0]; if (!p) return;
  const b = p.mesh.userData.board, old = b.material.map, H = old && old.image ? old.image.height : 250;
  const tex = ownDraws(() => labelTexture(text, { H, grow: 100 }));
  b.material.map = tex; b.material.emissiveMap = tex; b.material.needsUpdate = true;
  if (old) old.dispose();
}
// the gate is answered: the field lets go (the card fades with it)
function writeDone() { const el = card.querySelector('input.wgap'); if (el) { el.blur(); el.disabled = true; } }

// ---------- a phone with the soft keyboard open ----------
// The keyboard shrinks the visual viewport, not the window. While a ride in writing mode is on and the visible part is short
// (a phone at 390 by 844 keeps about 500 px above its keyboard), the picture is drawn into the visible part only and the card
// sits at its bottom, just above the keyboard, with the field next to the keys; the sign stays in the middle of the picture
// above it. The same layout serves any short portrait window, so a desktop browser at 390 by 500 shows it too.
const vv = window.visualViewport;
let drawnH = 0;
function fitView() {
  const h = vv ? vv.height : innerHeight, top = vv ? vv.offsetTop : 0;
  const cramped = (S.mode === 'ride' || S.mode === 'intro') && (SAVE.settings.write || 0) > 0 && h < 600 && innerWidth <= 700;
  document.body.classList.toggle('cramped', cramped);
  const root = document.documentElement.style;
  root.setProperty('--vvtop', (cramped ? top : 0) + 'px');
  root.setProperty('--kb', (cramped ? Math.max(0, innerHeight - top - h) : 0) + 'px');
  const want = cramped ? Math.round(h) : innerHeight;
  if (want !== drawnH) {
    drawnH = want; camera.aspect = innerWidth / want; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, want); postSize();
  }
}
if (vv) { vv.addEventListener('resize', fitView); vv.addEventListener('scroll', fitView); }
addEventListener('resize', () => { drawnH = innerHeight; fitView(); });   // render.js sized it to the window first
addEventListener('focusin', fitView); addEventListener('focusout', fitView);
drawnH = innerHeight;

export { fitView, send as writeSend, writeCard, writeDone };
