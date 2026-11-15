// Writing mode frames (PLAN.md phase 6) on the real GPU: a Spelling fork, a de/het fork, a miss with its letters marked and a
// typo, at laptop size, on a phone at 390 by 844, and on the same phone with the soft keyboard open (the viewport cut to the
// part above the keys: 390 by 470, which is what a phone's visual viewport keeps). The answers are typed with page.keyboard
// into the card's field and sent with Enter, as a player would; on the phone sizes the field is tapped first.
// The game is held as qa/ride.mjs holds it (seeded Math.random, virtual timers, its loop stepped with NRstep), so the frames are
// the same each run. Prints, per frame, the verdict, the field's and the sign's place on screen, draw calls and page errors.
// usage: node qa/dt/write-shots.mjs [--base http://localhost:8783/index.html] [--out dir] [--jobs spell,dehet,miss,typo]
//                                   [--sizes laptop,phone,kbd] [--swift]
// Wrap it in flock /tmp/nachtrit-browser.lock on a shared machine: one headless browser at a time.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const argv = process.argv.slice(2), val = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const base = val('base', 'http://localhost:8783/index.html');
const out = val('out', `qa/out/write-shots/${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}`);
const jobs = val('jobs', 'spell,dehet,miss,typo').split(','), sizes = val('sizes', 'laptop,phone,kbd').split(',');
const swift = argv.includes('--swift');
fs.mkdirSync(out, { recursive: true });

const SIZES = { laptop: { width: 1280, height: 800, touch: false }, phone: { width: 390, height: 844, touch: true }, kbd: { width: 390, height: 470, touch: true } };
// level, ladder step, which entry to bring to the front of the queue, what to type, and when to take the frame
const JOBS = {
  spell: { level: 6, write: 1, pick: 'spell', type: 'right', at: 'typed' },
  dehet: { level: 41, write: 2, pick: 'dehet', type: 'right', at: 'typed' },
  miss: { level: 6, write: 1, pick: 'spell', type: 'wrong', at: 'why' },
  typo: { level: 7, write: 3, pick: 'tweeënveertig', type: 'typo', at: 'toast' },
};

function pageInit() {   // as qa/ride.mjs: seeded random, virtual timers, the loop held
  localStorage.setItem('nachtrit.intro', 'short'); localStorage.setItem('nachtrit.lamphint', '1'); localStorage.setItem('nachtrit.taught', '1');
  let a = 1; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const q = []; let now = 0, nextId = 0;
  window.setTimeout = (fn, ms, ...args) => { const id = --nextId; q.push({ id, at: now + (+ms || 0), fn, args }); return id; };
  window.clearTimeout = id => { const i = q.findIndex(t => t.id === id); if (i >= 0) q.splice(i, 1); };
  window.requestAnimationFrame = () => 0;
  window.__vt = { tick(sec) { now += sec * 1000; for (;;) { let k = -1; for (let i = 0; i < q.length; i++) if (q[i].at <= now && (k < 0 || q[i].at < q[k].at)) k = i; if (k < 0) return; const t = q.splice(k, 1)[0]; if (typeof t.fn === 'function') t.fn(...t.args); } } };
}
// in the page: put the wanted entry first in the queue (the road already planned stays), then ride until its written gate is up
async function prepare(pick) {
  const { itemToEntry } = await import(`./src/forks.js?v=${window.NR_VERSION}`), { taskOf } = await import(`./src/tasks.js?v=${window.NR_VERSION}`);
  const L = LEVELS.find(l => l.id === NR.__level);
  const items = L.items.filter(it => pick === 'dehet' ? it.dehet : pick === 'spell' ? (it.parts || []).some(p => typeof p !== 'string' && taskOf({ o: p.o, a: p.a, r: p.r, task: p.task, entry: it }) === 'spell') : (it.parts || []).some(p => typeof p !== 'string' && p.o[p.a] === pick));
  if (!items.length) return 'no item for ' + pick;
  NR.queue.unshift(itemToEntry(items[0], L.items, 3));
  return 'ok';
}
function rideTo([what, target]) {   // step until the frame we want; returns what is on screen
  const ok = () => {
    const g = NR.activeFork, el = document.querySelector('#card input.wgap');
    if (what === 'field') return g && g.write && el && !el.disabled && g.legT > 0.6 && (!target || g.fork.o[g.fork.a] === target);
    if (what === 'why') return NR.whyT > 0 && NR.whyT < 2.6;
    if (what === 'toast') return +document.getElementById('toast').style.opacity > 0.5 && /diff/.test(document.getElementById('toast').innerHTML);
    return false;
  };
  for (let i = 0; i < 60 * 240; i++) {
    if (NR.mode === 'dead') return 'ended';
    if (ok()) { NRstep(1); return 'ok'; }
    NRstep(1, () => __vt.tick(1 / 60));
    const g = NR.activeFork;
    if (g && !g.write) { const p = g.posts.find(q => q.oi === g.fork.a); if (p) NR.lane = p.lane; }   // a steered fork: ride the right sign
    const fe = document.querySelector('#card input.wgap');   // another written gap than the one we want a frame of: write it right
    if (fe && !fe.disabled && fe.__fork && !fe.__fork.sent && (what !== 'field' || (target && fe.__fork.o[fe.__fork.a] !== target))) {
      fe.value = fe.__fork.o[fe.__fork.a]; fe.dispatchEvent(new Event('input')); fe.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    }
    if (i % 12 === 0 && NR.mode === 'ride' && !NR.activeFork) {   // stay on the road: dodge, as the autopilot does
      const near = NR.objs.filter(o => !o.hit && o.d - NR.dist > 0 && o.d - NR.dist < 22 && (o.type === 'obstacle' || o.type === 'puddle'));
      if (near.some(o => o.lane === NR.lane)) NR.lane = [0, 1, 2].find(l => !near.some(o => o.lane === l)) ?? NR.lane;
    }
  }
  return 'timeout';
}
function frame() {   // draw the frame into an image under the HUD (a headless screenshot does not see the WebGL canvas); draw calls
  const r = NRpost().renderer; r.info.autoReset = false; r.info.reset(); NRstep(1); const calls = r.info.render.calls; r.info.autoReset = true;
  document.querySelectorAll('img.__shot').forEach(i => i.remove());
  const c = r.domElement, img = new Image(); img.className = '__shot'; img.src = c.toDataURL();
  img.style.cssText = `position:fixed;left:0;top:${c.getBoundingClientRect().top}px;width:${c.clientWidth}px;height:${c.clientHeight}px;z-index:1`; document.body.appendChild(img);
  const rect = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]; };
  // the written sign's board on screen, from the camera
  const g = NR.objs.find(o => o.type === 'gate' && o.gate.write && !o.gate.resolved), cam = NRcam && NRcam();
  let sign = null;
  if (g && cam) { const m = g.gate.posts[0].mesh, b = m.userData.board, v = new (NRpost().THREE.Vector3)(); b.getWorldPosition(v); v.project(cam); sign = [Math.round((v.x + 1) / 2 * c.clientWidth), Math.round(c.getBoundingClientRect().top + (1 - v.y) / 2 * c.clientHeight)]; }
  return { calls, card: rect('#card'), field: rect('#card input.wgap'), toast: rect('#toast'), sign, canvasH: c.clientHeight, cramped: document.body.classList.contains('cramped'),
    who: document.querySelector('#card .who').textContent, en: document.querySelector('#card .en').innerHTML, verdict: NR.__wv || '' };
}

const args = swift ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--headless=new', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=gl'];
const browser = await chromium.launch(swift ? { headless: true, args } : { executablePath: '/usr/bin/google-chrome', headless: true, args });
let bad = 0;
for (const jn of jobs) for (const sn of sizes) {
  const J = JOBS[jn], Z = SIZES[sn];
  const ctx = await browser.newContext({ viewport: { width: Z.width, height: Z.height }, hasTouch: Z.touch, isMobile: Z.touch, deviceScaleFactor: Z.touch ? 2 : 1 });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(pageInit);
  await page.goto(`${base}?unlock=1&shot=0&level=${J.level}&renderer=webgl&gpu=low&write=${J.write}`, { waitUntil: 'load' });
  for (let t = 0; t < 120000; t += 250) { if (await page.evaluate(() => !!(window.NR && window.NRstep && [...document.images].some(i => i.style.zIndex === '1'))).catch(() => false)) break; await page.waitForTimeout(250); }
  await page.evaluate(lv => { document.querySelectorAll('img').forEach(i => { if (i.style.zIndex === '1') i.remove(); }); NR.__level = lv; }, J.level);
  const prep = await page.evaluate(prepare, J.pick);
  const target = /^(spell|dehet)$/.test(J.pick) ? '' : J.pick;
  let state = prep === 'ok' ? await page.evaluate(rideTo, ['field', target]) : prep;
  // tap the field on a phone, then type what the job asks, letter by letter, through the keyboard
  const answer = await page.evaluate(kind => {
    const f = document.querySelector('#card input.wgap').__fork, right = f.o[f.a];
    return kind === 'wrong' ? f.o.find((x, i) => i !== f.a) : kind === 'typo' ? right.normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC') : right;
  }, J.type).catch(() => '');
  if (state === 'ok') {
    if (Z.touch) await page.tap('#card input.wgap'); else await page.focus('#card input.wgap');
    await page.keyboard.type(answer, { delay: 20 });
    if (J.at !== 'typed') { await page.keyboard.press('Enter'); state = await page.evaluate(rideTo, [J.at, '']); }
  }
  await page.evaluate(() => { const g = NR.objs.find(o => o.type === 'gate' && o.gate.write); NR.__wv = ''; for (const o of NR.objs) if (o.gate && o.gate.fork.wv) NR.__wv = o.gate.fork.wv.verdict; });
  const info = await page.evaluate(frame);
  await page.waitForTimeout(400);   // the card's fade is real time
  const file = path.join(out, `${jn}-${sn}.png`); await page.screenshot({ path: file });
  const fail = state !== 'ok' || errors.length || info.calls >= 600;
  if (fail) bad++;
  console.log(`${jn} ${sn} (${Z.width}x${Z.height}): ${state}, typed "${answer}", verdict ${info.verdict || '-'}, draw calls ${info.calls}, card ${JSON.stringify(info.card)}, field ${JSON.stringify(info.field)}, sign at ${JSON.stringify(info.sign)}, picture ${info.canvasH} px${info.cramped ? ' (keyboard layout)' : ''}, errors ${errors.length}${fail ? '  FAIL' : ''}\n    ${file}`);
  for (const e of errors.slice(0, 3)) console.log('    ' + e.slice(0, 200));
  await ctx.close();
}
await browser.close();
console.log('out:', path.resolve(out));
process.exit(bad ? 1 : 0);
