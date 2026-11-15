// The shop on the real GPU (PLAN.md phase 5 item 4): the map with the shop button, the night shop, a purchase, the one-cent
// Tikkie paid, then level 1 carrying all four items: the bag pill in the HUD, the dead stepping aside for the bell, and the crib
// note on a fork's card. At 1280x800 and at 390x844. Checks the save after each purchase, the learner model after the crib,
// page errors and draw calls. The ride is stepped (seeded Math.random, the animation loop parked, as qa/ride.mjs) so the
// frames are the same on every run; the bot (qa/lampbot.js) steers and does not dodge, so the bell has a dead one to ring for.
// One headless browser on this machine at a time: run it as  flock /tmp/nachtrit-browser.lock node qa/dt/shop-shots.mjs
// usage: node qa/dt/shop-shots.mjs [--base http://localhost:8782/index.html] [--out dir] [--swift]
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const argv = process.argv.slice(2), val = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const base = val('base', 'http://localhost:8782/index.html'), swift = argv.includes('--swift');
const out = path.resolve(val('out', path.join('qa', 'out', 'shop', new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19))));
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch(swift
  ? { headless: true, args: ['--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }
  : { executablePath: '/usr/bin/google-chrome', headless: true, args: ['--headless=new', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=gl'] });
const errors = [], shots = [], log = (...a) => console.log(...a);
const blank = base.replace(/index\.html.*$/, 'voice/ids.json');   // a page of the same origin that is not the game
const START = { v: 1, ride: 3, stars: { 1: 3, 2: 2, 3: 3, 41: 2 }, scores: {}, flags: { intro: 1, taught: 1, go: 1, lamphint: 1 }, settings: { voice: 0 }, items: {}, rules: {}, purse: 9500, inv: { stroop: 1 } };

async function newPage(w, h) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: w < 600, isMobile: w < 600 }); page.setDefaultTimeout(120000);   // a phone: touch, coarse pointer
  await page.route('**/favicon.ico', r => r.fulfill({ status: 204, body: '' }));
  page.on('pageerror', e => errors.push(`${w}: ${e}`)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(`${w}: ${m.text()}`); });   // a failed load is listed with its URL below
  page.on('response', r => { if (r.status() >= 400) errors.push(`http ${r.status()}: ${r.url()}`); });
  return page;
}
const shot = async (page, name) => { const f = path.join(out, name + '.png'); await page.waitForTimeout(300); await page.screenshot({ path: f }); shots.push(f); };
const save = page => page.evaluate(() => JSON.parse(JSON.stringify(NRsave())));

// ---------- the shop on the map ----------
async function shop(w, h, tag) {
  const page = await newPage(w, h);
  await page.goto(blank); await page.evaluate(s => { localStorage.clear(); localStorage.setItem('nachtrit.save', JSON.stringify(s)); }, START);
  await page.goto(base + '?map=1'); await page.waitForFunction(() => window.NRshop && document.getElementById('map').style.display === 'flex');
  log(`${tag}: shop button "${await page.textContent('#shopbtn')}", prices at tier ${await page.evaluate(() => NRshop.tier())}`);
  await shot(page, `map-shop-button-${tag}`);
  await page.click('#shopbtn'); await page.waitForSelector('#shop .si');
  const rows = await page.$$eval('#shop .si', els => els.map(e => e.querySelector('b').textContent + ' ' + (e.querySelector('button') ? e.querySelector('button').textContent : e.querySelector('.paid').textContent)));
  log(`${tag}: the shop lists ${rows.join(' | ')}`);
  const fit = await page.evaluate(() => ({ scrollW: document.documentElement.scrollWidth, buy: Math.min(...[...document.querySelectorAll('#shop .buy')].map(b => b.getBoundingClientRect().height)), focus: document.activeElement && document.activeElement.dataset.buy }));
  log(`${tag}: fits ${JSON.stringify(fit)}`); assert.ok(fit.scrollW <= w && fit.buy >= 44, 'no sideways scroll, buttons a thumb can hit');
  await shot(page, `shop-${tag}`);
  // a purchase: the bell, with the keyboard on desktop (down to it, Enter), with a tap on the phone
  const before = await save(page);
  if (w > 600) { await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); } else await page.tap('button[data-buy="bell"]');
  await page.waitForFunction(() => document.getElementById('sh_msg').textContent);
  let s = await save(page);
  log(`${tag}: bought "${await page.textContent('#sh_msg')}" purse ${before.purse} -> ${s.purse}, bag ${JSON.stringify(s.inv)}`);
  assert.equal(s.inv.bell, 1); assert.equal(s.purse, before.purse - await page.evaluate(() => NRshop.price('bell')));
  await shot(page, `shop-bought-${tag}`);
  // the Tikkie: asks once, then pays and sets save.flags.tikkie
  await page.evaluate(() => { NRsave().purse = 60000; NRbook.persist(); NRshop.open(); });
  await page.click('button[data-buy="tikkie"]'); log(`${tag}: first press: "${await page.textContent('#sh_msg')}"`);
  await page.click('button[data-buy="tikkie"]'); await page.waitForSelector('#shop .si.done');
  s = await save(page); assert.equal(s.flags.tikkie, 1);
  log(`${tag}: Tikkie paid, flags.tikkie ${s.flags.tikkie}, purse ${s.purse}, row "${await page.textContent('#shop .si.done .st')}"`);
  await page.reload(); await page.waitForFunction(() => window.NRsave && document.getElementById('map').style.display === 'flex');
  assert.equal((await save(page)).flags.tikkie, 1, 'kept after a reload');
  await page.click('#shopbtn'); await page.waitForSelector('#shop .si.done');
  await page.evaluate(() => { const r = document.querySelector('#shop .si.done'); r.scrollIntoView({ block: 'center' }); });
  await shot(page, `shop-tikkie-paid-${tag}`);
  await page.keyboard.press('Escape'); assert.equal(await page.evaluate(() => document.getElementById('shop').style.display), 'none', 'Escape closes the shop');
  await page.close();
}

// ---------- level 1 with the bag ----------
function pageInit() {   // as qa/ride.mjs: seeded Math.random, timers on a virtual clock the steps advance, the loop held
  let a = 1; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const q = []; let now = 0, nextId = 0;
  window.setTimeout = (fn, ms, ...args) => { const id = --nextId; q.push({ id, at: now + (+ms || 0), fn, args }); return id; };
  window.clearTimeout = id => { const i = q.findIndex(t => t.id === id); if (i >= 0) q.splice(i, 1); };
  window.requestAnimationFrame = () => 0;
  window.__tick = sec => { now += sec * 1000; for (;;) { let k = -1; for (let i = 0; i < q.length; i++) if (q[i].at <= now && (k < 0 || q[i].at < q[k].at)) k = i; if (k < 0) return; const t = q.splice(k, 1)[0]; if (typeof t.fn === 'function') t.fn(...t.args); } };
}
async function ride(w, h, tag, inv) {
  const page = await newPage(w, h);
  await page.goto(blank); await page.evaluate(({ s, inv }) => { localStorage.clear(); localStorage.setItem('nachtrit.save', JSON.stringify(Object.assign({}, s, { settings: { voice: 0 }, inv }))); }, { s: START, inv });
  await page.addInitScript(pageInit);
  await page.goto(base + '?unlock=1&shot=0&level=1&renderer=webgl');
  for (let t = 0; !(await page.evaluate(() => !!(window.NR && window.NRstep && [...document.images].some(i => i.style.zIndex === '1'))).catch(() => false)); t += 250) {   // polled from here: the page's timers are virtual
    if (t > 180000) throw new Error('level 1 did not boot'); await new Promise(r => setTimeout(r, 250));
  }
  await page.evaluate(async () => { document.querySelectorAll('img').forEach(i => { if (i.style.zIndex === '1') i.remove(); }); eval(await (await fetch('qa/lampbot.js')).text()); window.__nl = NR.objs.some(o => o.lane === 2) ? 3 : 2; window.__noDodge = true; });
  const frame = async on => page.evaluate(on => {   // the WebGL frame as an image under the HUD (a headless screenshot misses the canvas)
    document.querySelectorAll('img.__shot').forEach(i => i.remove()); if (!on) return;
    const r = NRpost().renderer; NRbright(); const img = new Image(); img.className = '__shot'; img.src = r.domElement.toDataURL();
    img.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:1'; document.body.appendChild(img);
  }, on);
  // step until want() holds, the bot steering every 12 frames; at most max frames, in chunks of 600 (one evaluate stays short)
  const until = async (want, max) => {
    for (let done = 0; done < max; done += 600) {
      const n = await page.evaluate(({ want, max }) => {
        const f = new Function('return (' + want + ')()'), r = NRpost().renderer, draw = r.render; r.render = () => {};   // nothing drawn while stepping
        try { for (let n = 0; n < max; n += 12) { if (NR.mode === 'ride') __bot(true); NRstep(12, () => __tick(1 / 60)); if (f()) return n; if (NR.mode === 'dead') return -1; } }
        finally { r.render = draw; }
        return -2;
      }, { want, max: Math.min(600, max - done) });
      if (n !== -2) return n === -1 ? -1 : done + n;
    }
    return -2;
  };
  let n = await until('() => NR.mode === "ride" && NR.dist > 60', 60 * 60);
  const calls = [];
  const info = async () => { const c = await page.evaluate(() => { const i = NRpost().renderer.info, was = i.autoReset; i.autoReset = false; i.reset(); NRstep(1, () => __tick(1 / 60)); const n = i.render.calls; i.autoReset = was; return n; }); calls.push(c); return { calls: c }; };   // every pass of one frame
  log(`${tag}: riding at ${await page.evaluate(() => Math.round(NR.dist))} m, bag ${await page.evaluate(() => JSON.stringify(NR.carry))}, draw calls ${(await info()).calls}`);
  await frame(true); await shot(page, `ride-bag-${tag}`); await frame(false);
  // the crib note: the first fork that has one, the bag offering it half a second into its reading; then H
  n = await until('() => { const g = NR.activeFork; return g && g.legT > 0.5 && document.getElementById("bagpill").classList.contains("offer"); }', 60 * 400);
  assert.ok(n >= 0, 'a fork with a crib note');
  log(`${tag}: the bag offers the crib note: "${await page.textContent('#bag')}"`);
  await frame(true); await shot(page, `ride-crib-offer-${tag}`); await frame(false);
  if (w < 600) await page.tap('#bagpill'); else await page.keyboard.press('h');   // a thumb on the bag, or H
  await page.evaluate(() => NRstep(20, () => __tick(1 / 60)));
  const c = await page.evaluate(() => ({ nl: NR.activeFork && NR.activeFork.fork.entry.nl, line: document.querySelector('#card .whyline').textContent, task: document.querySelector('#card .task').textContent, budget: NR.activeFork && NR.activeFork.budget }));
  log(`${tag}: crib note on "${c.nl}" (${c.task}): "${c.line}", budget now ${c.budget && c.budget.toFixed(2)} s, draw calls ${(await info()).calls}`);
  await frame(true); await shot(page, `ride-crib-${tag}`); await frame(false);
  // the bell: the next dead one in the lane (the bot does not dodge)
  n = await until('() => NR.itemLog.some(u => u.id === "bell")', 60 * 200);
  if (n >= 0) { await page.evaluate(() => NRstep(24, () => __tick(1 / 60))); log(`${tag}: the bell rang at ${await page.evaluate(() => NR.itemLog.find(u => u.id === 'bell').at)} m, draw calls ${(await info()).calls}`); await frame(true); await shot(page, `ride-bell-${tag}`); await frame(false); }
  else log(`${tag}: no dead one in the lane (${n})`);
  await until('() => NR.mode === "dead"', 60 * 600);
  const end = await page.evaluate(() => ({ mode: NR.mode, delivered: NR.delivered + '/' + NR.deliveriesTotal, used: NR.itemLog.map(u => u.id), purse: NRsave().purse, inv: NRsave().inv,
    crib: [...NR.noted].filter(([k, v]) => v.crib).map(([k, v]) => v.nl + ' ' + JSON.stringify(NRsave().items[k])), money: document.getElementById('s_money').textContent }));
  log(`${tag}: end ${JSON.stringify(end)}`);
  await shot(page, `ride-end-${tag}`);
  log(`${tag}: draw calls ${calls.join(', ')}; most ${Math.max(...calls)}`); assert.ok(Math.max(...calls) < 600, 'draw calls under 600');
  await page.close();
}

for (const [w, h, tag] of [[1280, 800, 'desktop'], [390, 844, '390']]) {
  await shop(w, h, tag);
  await ride(w, h, tag, { stroop: 1, bell: 1, treats: 1, crib: 1 });
}
await browser.close();
log('errors:', errors.length, errors.slice(0, 5).join(' | '));
for (const f of shots) log('shot:', f);
process.exit(errors.length ? 1 : 0);
