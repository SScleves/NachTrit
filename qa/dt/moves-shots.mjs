// Phase 7 on the real GPU (PLAN.md phase 7, BACKLOG A3): the low barrier and the jump over it, the bar and the duck under it,
// a car coming in its lane, each power-up on the road, and the bag pill with a power-up working and its seconds, at 1280x800
// and on a phone at 390x844. The ride is stepped (seeded Math.random, the animation loop parked, as qa/ride.mjs) on a level
// whose fillers each get the next stretch of a fixed list (?stretches=), so every piece turns up; the bot (qa/lampbot.js)
// steers and jumps and ducks through the game's own keys (NRmoveBot). On the phone it also swipes: up between forks jumps, up
// in a reading window is go and does not jump, down ducks, and neither swipe does anything while the writing field has the
// keyboard. Checks page errors and draw calls (under 600).
// One headless browser on this machine at a time: run it as  flock /tmp/nachtrit-browser.lock node qa/dt/moves-shots.mjs
// usage: node qa/dt/moves-shots.mjs [--base http://localhost:8785/index.html] [--level 99] [--out dir] [--swift]
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const argv = process.argv.slice(2), val = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const base = val('base', 'http://localhost:8785/index.html'), swift = argv.includes('--swift'), level = val('level', '99');
const out = path.resolve(val('out', path.join('qa', 'out', 'moves', new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19))));
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch(swift
  ? { headless: true, args: ['--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }
  : { executablePath: '/usr/bin/google-chrome', headless: true, args: ['--headless=new', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=gl'] });
const errors = [], shots = [], calls = [], log = (...a) => console.log(...a);
const blank = base.replace(/index\.html.*$/, 'voice/ids.json');
const START = { v: 1, ride: 3, stars: { 1: 3 }, scores: {}, flags: { intro: 1, taught: 1, go: 1, lamphint: 1 }, settings: { voice: 0 }, items: {}, rules: {}, purse: 0, inv: {} };

function pageInit() {   // as qa/ride.mjs: seeded Math.random, timers on a virtual clock the steps advance, the loop held
  let a = 1; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const q = []; let now = 0, nextId = 0;
  window.setTimeout = (fn, ms, ...args) => { const id = --nextId; q.push({ id, at: now + (+ms || 0), fn, args }); return id; };
  window.clearTimeout = id => { const i = q.findIndex(t => t.id === id); if (i >= 0) q.splice(i, 1); };
  window.requestAnimationFrame = () => 0;
  window.__tick = sec => { now += sec * 1000; for (;;) { let k = -1; for (let i = 0; i < q.length; i++) if (q[i].at <= now && (k < 0 || q[i].at < q[k].at)) k = i; if (k < 0) return; const t = q.splice(k, 1)[0]; if (typeof t.fn === 'function') t.fn(...t.args); } };
}
async function open(w, h, query, save) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: w < 600, isMobile: w < 600 }); page.setDefaultTimeout(120000);
  await page.route('**/favicon.ico', r => r.fulfill({ status: 204, body: '' }));
  page.on('pageerror', e => errors.push(`${w}: ${e}`)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(`${w}: ${m.text()}`); });
  page.on('response', r => { if (r.status() >= 400) errors.push(`http ${r.status()}: ${r.url()}`); });
  await page.goto(blank); await page.evaluate(s => { localStorage.clear(); localStorage.setItem('nachtrit.save', JSON.stringify(s)); }, save || START);
  await page.addInitScript(pageInit);
  await page.goto(`${base}?unlock=1&shot=0&level=${level}&renderer=webgl&dawn=0${query}`);
  for (let t = 0; !(await page.evaluate(() => !!(window.NR && window.NRstep && [...document.images].some(i => i.style.zIndex === '1'))).catch(() => false)); t += 250) {
    if (t > 180000) throw new Error('the level did not boot'); await new Promise(r => setTimeout(r, 250));
  }
  await page.evaluate(async () => { document.querySelectorAll('img').forEach(i => { if (i.style.zIndex === '1') i.remove(); }); eval(await (await fetch('qa/lampbot.js')).text()); window.__nl = NR.objs.some(o => o.lane === 2) ? 3 : 2; });
  return page;
}
const frame = (page, on) => page.evaluate(on => {   // the WebGL frame as an image under the HUD (a headless screenshot misses the canvas)
  document.querySelectorAll('img.__shot').forEach(i => i.remove()); if (!on) return;
  const r = NRpost().renderer; NRbright(); const img = new Image(); img.className = '__shot'; img.src = r.domElement.toDataURL();
  img.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:1'; document.body.appendChild(img);
}, on);
// step frame by frame until want() holds (the bot steering and moving every 12 frames, as qa/ride.mjs); at most max frames
async function until(page, want, max, bot = true) {
  for (let done = 0; done < max; done += 600) {
    const n = await page.evaluate(({ want, max, bot }) => {
      const f = new Function('return (' + want + ')()'), r = NRpost().renderer, draw = r.render; r.render = () => {};
      try { for (let n = 0; n < max; n++) { if (bot && NR.mode === 'ride' && n % 12 === 0) __bot(true); NRstep(1, () => __tick(1 / 60)); if (f()) return n; if (NR.mode === 'dead') return -1; } }
      finally { r.render = draw; }
      return -2;
    }, { want, max: Math.min(600, max - done), bot });
    if (n !== -2) return n === -1 ? -1 : done + n;
  }
  return -2;
}
const drawCalls = page => page.evaluate(() => { const i = NRpost().renderer.info, was = i.autoReset; i.autoReset = false; i.reset(); NRstep(1, () => __tick(1 / 60)); const n = i.render.calls; i.autoReset = was; return n; });
async function shot(page, name) {
  const c = await drawCalls(page); calls.push(c);
  await frame(page, true); await page.waitForTimeout(250); const f = path.join(out, name + '.png'); await page.screenshot({ path: f }); shots.push(f); await frame(page, false);
  return c;
}
const ahead = (kind, lo, hi) => `() => NR.objs.some(o => o.kind === '${kind}' && !o.hit && o.d - NR.dist > ${lo} && o.d - NR.dist < ${hi}${kind === 'car' ? ' && o.car.awake' : ''})`;

async function rideShots(w, h, tag) {
  const page = await open(w, h, '&stretches=hurdle,tulip,bar,car,coffee,clogs,flag');
  // each piece coming: 14 to 16 m ahead (a car: awake, driving at him)
  for (const [kind, lo, hi] of [['hurdle', 13, 16], ['tulip', 10, 13], ['bar', 13, 16], ['car', 16, 22], ['coffee', 10, 13], ['clogs', 10, 13], ['flag', 10, 13]]) {
    const n = await until(page, ahead(kind, lo, hi), 60 * 240);
    if (n < 0) { log(`${tag}: no ${kind} came (${n})`); continue; }
    log(`${tag}: ${kind} ahead at ${await page.evaluate(() => Math.round(NR.dist))} m, draw calls ${await shot(page, `${kind}-${tag}`)}`);
    if (kind === 'hurdle') {   // the jump at its top, over the barrier
      const m = await until(page, '() => NR.jumpT > 0.2 && NR.objs.some(o => o.kind === "hurdle" && o.d - NR.dist > -1.5 && o.d - NR.dist < 0.6)', 60 * 4);
      log(`${tag}: jump ${m >= 0 ? `at ${await page.evaluate(() => NR.jumpT.toFixed(2))} s, ${await shot(page, `jump-${tag}`)} draw calls` : 'missed'}`);
    }
    if (kind === 'bar') {
      const m = await until(page, '() => NR.duckT > 0.12 && NR.objs.some(o => o.kind === "bar" && o.d - NR.dist > -1.2 && o.d - NR.dist < 1.5)', 60 * 4);
      log(`${tag}: duck ${m >= 0 ? `at ${await page.evaluate(() => NR.duckT.toFixed(2))} s, ${await shot(page, `duck-${tag}`)} draw calls` : 'missed'}`);
    }
    if (kind === 'coffee') {   // picked up: the bag pill shows the cup and its seconds
      const m = await until(page, '() => NR.carry.coffee === 3 && NR.carryT.coffee < 6.5', 60 * 6);
      log(`${tag}: bag "${await page.textContent('#bag')}" ${m >= 0 ? `${await shot(page, `bag-coffee-${tag}`)} draw calls` : 'not picked up'}`);
    }
    if (kind === 'flag') {
      const m = await until(page, '() => NR.carry.flag === 3', 60 * 6);
      if (m >= 0) log(`${tag}: bag "${await page.textContent('#bag')}", ${await shot(page, `bag-flag-${tag}`)} draw calls`);
    }
  }
  const s = await page.evaluate(() => ({ moves: NR.moves, log: NR.itemLog, inv: NRsave().inv }));
  log(`${tag}: moves ${JSON.stringify(s.moves)}, items ${JSON.stringify(s.log)}, bag in the save ${JSON.stringify(s.inv)}`);
  assert.equal(s.moves.hit, 0, 'the bot cleared every barrier and bar');
  await page.close();
}

// ---------- the phone's swipes ----------
const swipe = (page, dy) => page.evaluate(dy => {   // a finger on the picture, moved 120 px up or down
  const el = NRpost().renderer.domElement, x = innerWidth / 2, y = innerHeight / 2;
  const t0 = new Touch({ identifier: 1, target: el, clientX: x, clientY: y }), t1 = new Touch({ identifier: 1, target: el, clientX: x, clientY: y + dy });
  el.dispatchEvent(new TouchEvent('touchstart', { touches: [t0], changedTouches: [t0], bubbles: true }));
  el.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [t1], bubbles: true }));
  return { jumpT: NR.jumpT, duckT: NR.duckT, go: !!(NR.activeFork && NR.activeFork.go) };
}, dy);
async function phoneSwipes() {
  const page = await open(390, 844, '&stretches=hurdle');
  await page.evaluate(() => { window.__noMoves = true; });
  await until(page, '() => NR.mode === "ride" && !NR.activeFork && !(NR.whyT > 0) && NR.dist > 80', 60 * 60);
  let r = await swipe(page, -120); log(`phone: swipe up between forks -> jumpT ${r.jumpT}`); assert.equal(r.jumpT, 0, 'swipe up between forks jumps');
  await until(page, '() => NR.jumpT < 0', 60 * 2, false);
  r = await swipe(page, 120); log(`phone: swipe down -> duckT ${r.duckT}`); assert.equal(r.duckT, 0, 'swipe down ducks');
  await until(page, '() => NR.activeFork && NR.activeFork.legT > 0.3 && !NR.activeFork.go', 60 * 120);
  r = await swipe(page, -120); log(`phone: swipe up in a reading window -> go ${r.go}, jumpT ${r.jumpT}`); assert.ok(r.go && r.jumpT < 0, 'in a reading window swipe up is go, not a jump');
  await page.close();
  // writing mode: while the field has the keyboard, neither swipe jumps or ducks
  const pw = await open(390, 844, '&write=3&stretches=hurdle', Object.assign({}, START, { settings: { voice: 0, write: 3 } }));
  await pw.evaluate(() => { window.__noMoves = true; });
  const n = await until(pw, '() => { const el = document.querySelector("#card input.wgap"); return el && !el.disabled; }', 60 * 240);
  if (n < 0) { log('phone: no written gap came up'); await pw.close(); return; }
  await pw.evaluate(() => document.querySelector('#card input.wgap').focus());
  const u = await swipe(pw, -120), d = await swipe(pw, 120);
  log(`phone, field focused: swipe up -> jumpT ${u.jumpT}, swipe down -> duckT ${d.duckT}`);
  assert.ok(u.jumpT < 0 && d.duckT < 0, 'no jump or duck while the field has the keyboard');
  await frame(pw, true); await pw.waitForTimeout(250); const f = path.join(out, 'phone-writing-field.png'); await pw.screenshot({ path: f }); shots.push(f); await frame(pw, false);
  await pw.close();
}

await rideShots(1280, 800, 'desktop');
await rideShots(390, 844, '390');
await phoneSwipes();
await browser.close();
log(`draw calls ${calls.join(', ')}; most ${Math.max(...calls)}`); assert.ok(Math.max(...calls) < 600, 'draw calls under 600');
log('errors:', errors.length, errors.slice(0, 5).join(' | '));
for (const f of shots) log('shot:', f);
process.exit(errors.length ? 1 : 0);
