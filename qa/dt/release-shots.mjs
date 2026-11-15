// Phase 8 on the real GPU (PLAN.md phase 8): every screen a player meets, at the phone widths 320, 375, 390 and 430 (touch,
// isMobile) and at 1280x800, with checks. Per size: the loading line on a first open (the models held back), the map, How to
// play (top and the task labels), the shop, the word book (seeded words, some written), a ride with a streak and the bag (a
// power-up working), the first ride's hold message at its first fork, a fork card with its task label, the duck under a bar,
// the writing field with the soft keyboard (the viewport cut to what a phone keeps above its keys), and the end card with misses.
// The rides are stepped as qa/ride.mjs steps them (seeded Math.random, virtual timers, the loop held). On the phones the ride
// is steered by swipes (touch events on the picture) and checks them: left and right change lane, up in a reading window is
// go, up between forks jumps, down ducks. Checked on every size: no element of the top HUD row overlaps another or the sound
// button, no sideways scroll on any sheet, buttons a thumb can hit (44 px), draw calls under 600, no page errors.
// One headless browser at a time: flock /tmp/nachtrit-browser.lock node qa/dt/release-shots.mjs
// usage: node qa/dt/release-shots.mjs [--base http://localhost:8786/index.html] [--out dir] [--sizes 320,375,390,430,1280]
//                                     [--jobs loading,map,help,shop,book,ride,hold,duck,write]
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const argv = process.argv.slice(2), val = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const base = val('base', 'http://localhost:8786/index.html');
const out = path.resolve(val('out', path.join('qa', 'out', 'release', new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19))));
const SIZES = { 320: [320, 568, 308], 375: [375, 667, 387], 390: [390, 844, 470], 430: [430, 932, 582], 1280: [1280, 800, 800] };   // width, height, height above the soft keyboard
const sizes = val('sizes', '320,375,390,430,1280').split(','), jobs = val('jobs', 'loading,map,help,shop,book,ride,hold,duck,write').split(',');
fs.mkdirSync(out, { recursive: true });
const blank = base.replace(/index\.html.*$/, 'voice/ids.json');
const START = { v: 1, ride: 6, stars: { 1: 3, 2: 3, 3: 2, 4: 3, 5: 1, 6: 2, 7: 3, 8: 2, 9: 3, 10: 3, 11: 2 }, scores: {}, flags: { intro: 1, taught: 1, go: 1, lamphint: 1, jump: 1, duck: 1 },
  settings: { voice: 0 }, items: {}, rules: { v2: [12, 7], dehet: [20, 15], kof: [6, 2], sep: [9, 8] }, purse: 6420, inv: { stroop: 1, bell: 2, crib: 1, clogs: 1 } };
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--headless=new', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=gl'] });
const errors = [], shots = [], fails = [], allCalls = [], log = (...a) => console.log(...a);
const check = (ok, what) => { if (!ok) { fails.push(what); log('  FAIL ' + what); } return ok; };

function pageInit() {   // as qa/ride.mjs: seeded Math.random, timers on a virtual clock the steps advance, the loop held
  let a = 1; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const q = []; let now = 0, nextId = 0;
  window.setTimeout = (fn, ms, ...args) => { const id = --nextId; q.push({ id, at: now + (+ms || 0), fn, args }); return id; };
  window.clearTimeout = id => { const i = q.findIndex(t => t.id === id); if (i >= 0) q.splice(i, 1); };
  window.requestAnimationFrame = () => 0;
  window.__tick = sec => { now += sec * 1000; for (;;) { let k = -1; for (let i = 0; i < q.length; i++) if (q[i].at <= now && (k < 0 || q[i].at < q[k].at)) k = i; if (k < 0) return; const t = q.splice(k, 1)[0]; if (typeof t.fn === 'function') t.fn(...t.args); } };
}
async function newPage(sz, save) {
  const [w, h] = SIZES[sz], phone = w < 600;
  const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone }); page.setDefaultTimeout(180000);
  page.on('pageerror', e => errors.push(`${sz}: ${e}`)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(`${sz}: ${m.text()}`); });
  page.on('response', r => { if (r.status() >= 400) errors.push(`${sz} http ${r.status()}: ${r.url()}`); });
  if (save !== null) { await page.goto(blank); await page.evaluate(s => { localStorage.clear(); localStorage.setItem('nachtrit.save', JSON.stringify(s)); }, save || START); }
  return page;
}
async function shot(page, name) { const f = path.join(out, name + '.png'); await page.screenshot({ path: f }); shots.push(f); return f; }
// a sheet (help, shop, book): nothing wider than the screen, every button at least 44 px high
const sheetFit = (page, sel) => page.evaluate(sel => {
  const W = innerWidth, bs = [...document.querySelectorAll(sel + ' button')].filter(b => b.offsetParent);
  return { scrollW: Math.max(document.documentElement.scrollWidth, document.querySelector(sel).scrollWidth), W, small: bs.filter(b => b.getBoundingClientRect().height < 44).map(b => b.id || b.textContent.trim().slice(0, 12)) };
}, sel);

// ---------- the screens off the road ----------
async function loading(sz) {
  const page = await newPage(sz, null);
  await page.route(/assets\/models\/.*\.glb/, async r => { await new Promise(res => setTimeout(res, 6000)); await r.continue(); });   // a slow line
  await page.goto(blank); await page.evaluate(() => { localStorage.clear(); localStorage.setItem('nachtrit.save', JSON.stringify({ v: 1, flags: { intro: 1 } })); });
  await page.goto(base);
  await page.waitForFunction(() => window.NR, null, { timeout: 120000 });   // the game is up, the models are not
  const st = await page.evaluate(() => ({ text: document.getElementById('ltext').textContent, start: document.getElementById('go').disabled, shown: getComputedStyle(document.getElementById('loading')).display }));
  check(st.start && st.shown !== 'none', `${sz} loading: Start waits while the models load (${JSON.stringify(st)})`);
  await page.waitForTimeout(600); await shot(page, `loading-${sz}`);
  await page.waitForFunction(() => !document.getElementById('go').disabled, null, { timeout: 30000 });
  const done = await page.evaluate(() => ({ shown: getComputedStyle(document.getElementById('loading')).display, focus: document.activeElement && document.activeElement.id }));
  log(`${sz} loading: "${st.text}", then ready: line ${done.shown}, focus on ${done.focus}`);
  check(done.shown === 'none', `${sz} loading line gone when ready`);
  await page.waitForTimeout(1500); await shot(page, `title-${sz}`);
  await page.close();
}
async function mapScreens(sz) {
  const page = await newPage(sz);
  const book = async () => page.evaluate(() => {   // forty words met, of every strength, some written right
    const rows = NRbook.index().rows.filter(r => r.word).slice(0, 40);
    rows.forEach((r, i) => { NRsave().items[r.key] = [1 + i % 5, 3 + i % 4, 1 + i % 3, 5].concat(i % 3 === 0 ? [1 + i % 4] : []); }); NRbook.persist();
  });
  await page.goto(base + '?map=1'); await page.waitForFunction(() => window.NRhelp && document.getElementById('map').style.display === 'flex');
  if (jobs.includes('map')) { await page.waitForTimeout(1800); await shot(page, `map-${sz}`); }
  const tap = sel => SIZES[sz][0] < 600 ? page.tap(sel) : page.click(sel);
  if (jobs.includes('help')) {
    await tap('#helpbtn'); await page.waitForSelector('#h_body .ht');
    const f = await sheetFit(page, '#help'); log(`${sz} help: ${JSON.stringify(f)}`);
    check(f.scrollW <= f.W && !f.small.length, `${sz} help fits, thumb-sized buttons`);
    await shot(page, `help-${sz}`);
    await page.evaluate(() => document.querySelector('#h_body .ht').scrollIntoView({ block: 'start' })); await shot(page, `help-labels-${sz}`);
    await page.evaluate(() => document.querySelector('#h_body .hs').scrollIntoView({ block: 'end' })); await shot(page, `help-end-${sz}`);
    await tap('#h_amb'); const amb = await page.evaluate(() => [document.getElementById('h_amb').textContent, NRsave().settings.ambience]);
    check(amb[1] === 0, `${sz} night sounds off is kept in save.settings (${amb})`); await tap('#h_amb');
    await tap('#h_close');
  }
  if (jobs.includes('shop')) {
    await tap('#shopbtn'); await page.waitForSelector('#shop .si');
    const f = await sheetFit(page, '#shop'); log(`${sz} shop: ${JSON.stringify(f)}`); check(f.scrollW <= f.W && !f.small.length, `${sz} shop fits`);
    await shot(page, `shop-${sz}`); await tap('#sh_close');
  }
  if (jobs.includes('book')) {
    await book(); await tap('#bookbtn'); await page.waitForSelector('#b_list .bw');
    const f = await sheetFit(page, '#book'); log(`${sz} word book: ${JSON.stringify(f)}, written shown ${await page.locator('#b_list .wr').count()}`);
    check(f.scrollW <= f.W && !f.small.length, `${sz} word book fits`);
    await shot(page, `book-${sz}`);
    await page.evaluate(() => document.querySelector('#book .btabs button[data-tab=rules]').click()); await shot(page, `book-rules-${sz}`);
    await page.evaluate(() => document.querySelector('#book .btabs button[data-tab=words]').click());
  }
  await page.close();
}

// ---------- on the road ----------
async function rideStart(sz, query, save) {
  const page = await newPage(sz, save);
  await page.addInitScript(pageInit);
  await page.goto(`${base}?unlock=1&shot=0&renderer=webgl&dawn=0&${query}`);
  for (let t = 0; !(await page.evaluate(() => !!(window.NR && window.NRstep && [...document.images].some(i => i.style.zIndex === '1'))).catch(() => false)); t += 250) {
    if (t > 180000) throw new Error('the level did not boot'); await new Promise(r => setTimeout(r, 250));
  }
  await page.evaluate(async () => { document.querySelectorAll('img').forEach(i => { if (i.style.zIndex === '1') i.remove(); }); eval(await (await fetch('qa/lampbot.js')).text()); window.__nl = NR.objs.some(o => o.lane === 2) ? 3 : 2; });
  return page;
}
// step until want() holds; the bot rides (right answers, wisps, jumps and ducks), except at the forks listed in __miss (by count)
async function until(page, want, max) {
  for (let done = 0; done < max; done += 600) {
    const n = await page.evaluate(({ want, max }) => {
      const f = new Function('return (' + want + ')()'), r = NRpost().renderer, draw = r.render; r.render = () => {};
      const bot = () => {
        const g = NR.activeFork, k = NR.good + NR.bad;
        if (g && window.__miss && window.__miss.includes(k) && !g.write) { const p = g.posts.find(q => q.oi !== g.fork.a); if (p) { NR.lane = p.lane; return; } }
        __bot(true);
      };
      try { for (let n = 0; n < max; n++) { if (NR.mode === 'ride' && n % 12 === 0) bot(); NRstep(1, () => __tick(1 / 60)); if (f()) return n; if (NR.mode === 'dead') return -1; } }
      finally { r.render = draw; }
      return -2;
    }, { want, max: Math.min(600, max - done) });
    if (n !== -2) return n === -1 ? -1 : done + n;
  }
  return -2;
}
const drawCalls = page => page.evaluate(() => { const i = NRpost().renderer.info, was = i.autoReset; i.autoReset = false; i.reset(); NRstep(1, () => __tick(1 / 60)); const n = i.render.calls; i.autoReset = was; return n; });
async function frameShot(page, name) {
  const c = await drawCalls(page); allCalls.push(c);
  await page.evaluate(() => {   // the WebGL frame as an image under the HUD (a headless screenshot misses the canvas)
    document.querySelectorAll('img.__shot').forEach(i => i.remove());
    const r = NRpost().renderer, cv = r.domElement; NRbright(); const img = new Image(); img.className = '__shot'; img.src = cv.toDataURL();
    img.style.cssText = `position:fixed;left:0;top:${cv.getBoundingClientRect().top}px;width:${cv.clientWidth}px;height:${cv.clientHeight}px;z-index:1`; document.body.appendChild(img);
  });
  await page.waitForTimeout(350); const f = await shot(page, name);
  await page.evaluate(() => document.querySelectorAll('img.__shot').forEach(i => i.remove()));
  return c;
}
// the top HUD row: no two visible pills overlap, none runs under the sound button, all on one row
const hudRow = page => page.evaluate(() => {
  const els = ['lampwrap', 'walletpill', 'bagpill', 'soulspill', 'streakpill', 'distpill', 'snd'].map(id => document.getElementById(id)).filter(e => e && e.offsetParent && getComputedStyle(e).position !== 'fixed');
  const r = els.map(e => [e.id, e.getBoundingClientRect()]), bad = [];
  for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) { const a = r[i][1], b = r[j][1]; if (a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom && b.top < a.bottom) bad.push(r[i][0] + '/' + r[j][0]); }
  const tops = new Set(r.filter(x => x[0] !== 'snd').map(x => Math.round(x[1].top)));
  return { row: r.map(([id, b]) => `${id}:${Math.round(b.left)}-${Math.round(b.right)}`).join(' '), overlaps: bad, rows: tops.size, overflow: r.some(x => x[1].right > innerWidth) };
});
// a finger on the picture, moved dx, dy px (a swipe) or held still (a tap)
const swipe = (page, dx, dy) => page.evaluate(([dx, dy]) => {
  const el = NRpost().renderer.domElement, x = innerWidth / 2, y = innerHeight * 0.6;
  const t0 = new Touch({ identifier: 1, target: el, clientX: x, clientY: y }), t1 = new Touch({ identifier: 1, target: el, clientX: x + dx, clientY: y + dy });
  el.dispatchEvent(new TouchEvent('touchstart', { touches: [t0], changedTouches: [t0], bubbles: true }));
  el.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [t1], bubbles: true }));
  const g = NR.activeFork; return { lane: NR.lane, jumpT: NR.jumpT, duckT: NR.duckT, go: !!(g && g.go) };
}, [dx, dy]);

async function ride(sz) {   // level 11 with the bag: a streak, a power-up working, the swipes, a fork card, then on to the end card with misses
  const phone = SIZES[sz][0] < 600;
  const page = await rideStart(sz, 'level=11&stretches=coffee,hurdle,bar,flag');
  await page.evaluate(() => { window.__miss = [9, 14]; });
  if (phone) {   // the swipes, through the game's own touch handlers
    let n = await until(page, '() => NR.mode === "ride" && !NR.activeFork && NR.dist > 40 && NR.jumpT < 0 && NR.duckT < 0', 60 * 60);
    const l0 = await page.evaluate(() => NR.lane), L = await swipe(page, -90, 0), R = await swipe(page, 90, 0);
    check(L.lane === Math.max(0, l0 - 1) && R.lane === l0, `${sz} swipe left then right: lane ${l0} -> ${L.lane} -> ${R.lane}`);
    const T = await swipe(page, 0, 0), top = (await page.evaluate(() => window.__nl)) - 1;   // a tap on the right half steers right
    check(T.lane === Math.min(top, l0 + 1), `${sz} a tap on the right half steers right (${l0} -> ${T.lane})`); await swipe(page, -90, 0);
    const up = await swipe(page, 0, -120); check(up.jumpT === 0, `${sz} swipe up between forks jumps (jumpT ${up.jumpT})`);
    await page.evaluate(() => NRstep(60, () => __tick(1 / 60)));
    const dn = await swipe(page, 0, 120); check(dn.duckT === 0, `${sz} swipe down ducks (duckT ${dn.duckT})`);
    n = await until(page, '() => { const g = NR.activeFork; return g && g.armed && !g.resolved && !g.go && g.legT > 0.3 && NR.whyT <= 0; }', 60 * 120);
    const go = await swipe(page, 0, -120); check(go.go && go.jumpT < 0, `${sz} swipe up in a reading window is go, not a jump (go ${go.go}, jumpT ${go.jumpT})`);
    log(`${sz} swipes: lane ${l0} -> ${L.lane} -> ${R.lane}, tap -> ${T.lane}, up between forks jumpT ${up.jumpT}, down duckT ${dn.duckT}, up at a fork go ${go.go}`);
  }
  // a fork card with its task label, early in its reading window
  let n = await until(page, '() => { const g = NR.activeFork; return g && g.armed && !g.resolved && g.legT > 0.6 && g.legT < 1.2 && NR.whyT <= 0 && NR.streak >= 3; }', 60 * 300);
  const cardInfo = await page.evaluate(() => { const c = document.getElementById('card').getBoundingClientRect(), t = document.querySelector('#card .task'); return { task: t.textContent, taskPx: parseFloat(getComputedStyle(t).fontSize), enPx: parseFloat(getComputedStyle(document.querySelector('#card .en')).fontSize), card: [Math.round(c.top), Math.round(c.bottom), Math.round(c.width)] }; });
  const hud = await hudRow(page); log(`${sz} HUD ${JSON.stringify(hud)}`);
  check(!hud.overlaps.length && hud.rows === 1 && !hud.overflow, `${sz} HUD row: no overlaps, one row (${hud.overlaps.join(', ')})`);
  check(cardInfo.taskPx >= 12 && cardInfo.enPx >= 15, `${sz} card text readable (${JSON.stringify(cardInfo)})`);
  log(`${sz} fork card ${JSON.stringify(cardInfo)}, draw calls ${await frameShot(page, `fork-${sz}`)}`);
  // the streak and the bag with a power-up working
  n = await until(page, '() => NR.streak >= 3 && Object.values(NR.carry || {}).some(v => v === 3) && !NR.activeFork', 60 * 400);
  if (n < 0) n = await until(page, '() => NR.streak >= 3 && !NR.activeFork', 60 * 200);
  const h2 = await hudRow(page); check(!h2.overlaps.length && h2.rows === 1, `${sz} HUD row with the streak and the bag (${h2.row})`);
  log(`${sz} ride: streak ${await page.evaluate(() => NR.streak)}, bag "${await page.textContent('#bag')}", HUD ${h2.row}, draw calls ${await frameShot(page, `ride-streak-bag-${sz}`)}`);
  // a why card after a miss, then on to the end card
  n = await until(page, '() => NR.whyT > 0 && NR.whyT < 2.4', 60 * 600);
  if (n >= 0) log(`${sz} why card, draw calls ${await frameShot(page, `why-${sz}`)}`);
  n = await until(page, '() => NR.mode === "dead"', 60 * 900);
  await page.waitForTimeout(600);
  const end = await page.evaluate(() => ({ title: document.getElementById('sumtitle').textContent, delivered: NR.delivered + '/' + NR.deliveriesTotal, missed: document.querySelectorAll('#s_missed .mrow').length, scrollW: document.documentElement.scrollWidth }));
  log(`${sz} end card ${JSON.stringify(end)}`); check(end.scrollW <= SIZES[sz][0], `${sz} end card fits`);
  await shot(page, `end-${sz}`);
  await page.evaluate(() => { const s = document.getElementById('summary'); s.scrollTop = s.scrollHeight; }); await shot(page, `end-bottom-${sz}`);
  await page.close();
}
async function hold(sz) {   // a first ride: the first fork holds the bike, with the message; it must not cover the signs
  const page = await newPage(sz, Object.assign({}, START, { flags: { intro: 1, lamphint: 1 } }));
  await page.addInitScript(pageInit);
  await page.goto(`${base}?unlock=1&shot=0&renderer=webgl&dawn=0&level=1`);
  for (let t = 0; !(await page.evaluate(() => !!(window.NR && window.NRstep && [...document.images].some(i => i.style.zIndex === '1'))).catch(() => false)); t += 250) await new Promise(r => setTimeout(r, 250));
  await page.evaluate(() => document.querySelectorAll('img').forEach(i => { if (i.style.zIndex === '1') i.remove(); }));
  const n = await page.evaluate(() => { for (let i = 0; i < 60 * 120; i++) { NRstep(1, () => __tick(1 / 60)); if (NR.held) { NRstep(30, () => __tick(1 / 60)); return i; } } return -1; });
  const geo = await page.evaluate(() => {   // the toast and the card against the signs' boards on screen
    const g = NR.activeFork, cam = NRcam(), cv = NRpost().renderer.domElement, V = NRpost().THREE.Vector3, boxes = [];
    for (const p of (g ? g.posts : [])) { const b = p.mesh.userData.board, v = new V(); b.getWorldPosition(v); v.project(cam); boxes.push([Math.round((v.x + 1) / 2 * cv.clientWidth), Math.round((1 - v.y) / 2 * cv.clientHeight)]); }
    const r = id => { const e = document.getElementById(id), q = e.getBoundingClientRect(); return [Math.round(q.top), Math.round(q.bottom)]; };
    return { signs: boxes, toast: r('toast'), card: r('card'), lanes: r('lanes'), text: document.getElementById('toast').textContent };
  });
  const covered = geo.signs.filter(([x, y]) => (y >= geo.toast[0] - 20 && y <= geo.toast[1] + 20) || (y >= geo.card[0] && y <= geo.card[1]));
  log(`${sz} hold (frame ${n}): "${geo.text}" toast ${geo.toast}, card ${geo.card}, lanes ${geo.lanes}, signs at ${JSON.stringify(geo.signs)}`);
  check(n >= 0 && !covered.length, `${sz} the hold message and the card leave the signs clear (${JSON.stringify(covered)})`);
  log(`${sz} hold draw calls ${await frameShot(page, `hold-${sz}`)}`);
  await page.close();
}
async function duckShot(sz) {   // the duck under a bar, at its deepest
  const page = await rideStart(sz, 'level=75&stretches=bar');
  let n = await until(page, '() => NR.objs.some(o => o.kind === "bar" && !o.hit && o.d - NR.dist < 4 && o.d - NR.dist > 0.5) && NR.duckT > 0.15 && NR.duckT < 0.6', 60 * 300);
  log(`${sz} duck (${n}): duckT ${await page.evaluate(() => NR.duckT.toFixed(2))}, draw calls ${await frameShot(page, `duck-${sz}`)}`);
  await page.close();
}
async function write(sz) {   // the writing field; on a phone with the soft keyboard: the viewport cut to what is left above the keys
  const [w, h, kb] = SIZES[sz], phone = w < 600;
  const page = await rideStart(sz, 'level=6&write=3', Object.assign({}, START, { settings: { voice: 0, write: 3 } }));
  const n = await until(page, '() => { const g = NR.activeFork, el = document.querySelector("#card input.wgap"); return g && g.write && el && !el.disabled && g.legT > 0.4; }', 60 * 300);
  if (!check(n >= 0, `${sz} a written fork came up`)) { await page.close(); return; }
  if (phone) { await page.setViewportSize({ width: w, height: kb }); await page.tap('#card input.wgap'); } else await page.focus('#card input.wgap');
  const want = await page.evaluate(() => { const f = document.querySelector('#card input.wgap').__fork; return f.o[f.a]; });
  await page.keyboard.type(want.slice(0, Math.max(1, want.length - 2)), { delay: 15 });
  await page.evaluate(() => NRstep(2, () => __tick(1 / 60)));
  const g = await page.evaluate(() => { const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]; }; return { field: r('#card input.wgap'), card: r('#card'), cramped: document.body.classList.contains('cramped'), canvas: NRpost().renderer.domElement.clientHeight, H: innerHeight, focus: document.activeElement && document.activeElement.className }; });
  log(`${sz} writing "${want}" ${JSON.stringify(g)}`);
  check(g.field && g.field[3] <= g.H && g.field[1] >= 0 && g.focus === 'wgap', `${sz} the field is on screen above the keys and has the keyboard`);
  log(`${sz} writing draw calls ${await frameShot(page, `write-${sz}`)}`);
  await page.close();
}

for (const sz of sizes) {
  log(`---- ${sz} ----`);
  try {
    if (jobs.includes('loading')) await loading(sz);
    if (['map', 'help', 'shop', 'book'].some(j => jobs.includes(j))) await mapScreens(sz);
    if (jobs.includes('ride')) await ride(sz);
    if (jobs.includes('hold')) await hold(sz);
    if (jobs.includes('duck')) await duckShot(sz);
    if (jobs.includes('write')) await write(sz);
  } catch (e) { fails.push(`${sz}: ${e.message}`); log(`${sz} ERROR ${e.stack}`); }
}
await browser.close();
log(`draw calls: most ${Math.max(0, ...allCalls)} (${allCalls.length} frames)`); check(Math.max(0, ...allCalls) < 600, 'draw calls under 600');
log(`page errors: ${errors.length}`); errors.slice(0, 8).forEach(e => log('  ' + e.slice(0, 220)));
log(`checks failed: ${fails.length}`); fails.forEach(f => log('  ' + f));
log('out: ' + out);
process.exit(fails.length || errors.length ? 1 : 0);
