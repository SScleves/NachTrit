// A thumb on a phone, through the browser's own touch pipeline (CDP Input.dispatchTouchEvent: touchstart, touchmove, touchend),
// on a real-time ride of level 11 at 390x844. Checks what a player does at a fork once he has picked his word:
//   1. the Go button is up while the fork waits, a tap on it is go (the bike stops waiting and speeds up), the lane stays
//   2. a swipe up is go while the finger is still down (28 px), and does not steer
//   3. a short flick up (20 px) at a fork is go and never a steer; between forks it jumps and never steers
//   4. taps and sideways swipes still steer; a swipe down ducks
//   5. with no go at all the bike still waits out the fork's reading budget (the reading-time rule)
// --old runs the same strokes against a build without the Go button (the live site before this change) and only reports.
// One headless browser at a time: flock /tmp/nachtrit-browser.lock node qa/dt/phone-touch.mjs
// usage: node qa/dt/phone-touch.mjs [--base http://127.0.0.1:8787/index.html] [--level 11] [--old] [--shot dir]
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const argv = process.argv.slice(2), val = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; }, has = k => argv.includes('--' + k);
const base = val('base', 'http://127.0.0.1:8787/index.html'), level = +val('level', 11), old = has('old'), shotDir = val('shot');
const W = +val('w', 390), H = +val('h', 844);
const START = { v: 1, ride: 6, stars: { 1: 3, 2: 3, 3: 2, 4: 3, 5: 1, 6: 2, 7: 3, 8: 2, 9: 3, 10: 3, 11: 2 }, scores: {}, flags: { intro: 1, taught: 1, lamphint: 1, jump: 1, duck: 1, unlock: 1 },
  settings: { voice: 0, ambience: 0 }, items: {}, rules: {}, purse: 0, inv: {} };
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--headless=new', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=gl'] });
const fails = [], errors = [], log = (...a) => console.log(...a);
const check = (ok, what) => { log((ok ? '  ok   ' : old ? '  OLD  ' : '  FAIL ') + what); if (!ok && !old) fails.push(what); return ok; };

async function ride() {
  const page = await browser.newPage({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }); page.setDefaultTimeout(120000);
  page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.goto(base.replace(/index\.html.*$/, 'voice/ids.json'));
  await page.evaluate(s => { localStorage.clear(); localStorage.setItem('nachtrit.save', JSON.stringify(s)); }, START);
  await page.goto(base);
  await page.waitForFunction(() => window.NR && !document.getElementById('go').disabled);
  await page.evaluate(id => { window.goLevel(id); }, level);
  await page.click('#m_go');
  await page.waitForFunction(() => window.NR.mode === 'ride');
  await page.evaluate(() => { setInterval(() => { const S = window.NR; if (S.mode === 'ride') S.lamp = Math.max(S.lamp, 80); }, 200); });   // the lamp never ends the test
  const cdp = await page.context().newCDPSession(page);
  // a finger: down at x, y, moved by dx, dy in `steps` moves over `ms`, then up. `mid` runs while it is still down
  const stroke = async (x, y, dx, dy, ms = 80, steps = 4, mid = null) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let i = 1; i <= steps && (dx || dy); i++) { await page.waitForTimeout(ms / steps); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * i / steps, y: y + dy * i / steps }] }); }
    if (mid) await page.waitForTimeout(60);
    const during = mid ? await mid() : null;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(30);
    return during;
  };
  const st = () => page.evaluate(() => { const S = window.NR, g = S.activeFork, b = document.getElementById('gobtn'), r = b && b.getBoundingClientRect();
    return { lane: S.lane, jumpT: S.jumpT, duckT: S.duckT, slow: +S.slow.toFixed(3), slowTarget: +S.slowTarget.toFixed(3), why: S.whyT > 0, fork: !!g, armed: !!(g && g.armed), go: !!(g && g.go), hold: !!(g && g.hold), legT: g ? +g.legT.toFixed(2) : 0, budget: g ? g.budget : 0,
      btn: b ? { on: b.classList.contains('on'), x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height, op: +getComputedStyle(b).opacity, text: b.textContent } : null, mode: S.mode }; });
  const fork = () => page.waitForFunction(() => { const S = window.NR, g = S.activeFork; return S.mode === 'ride' && g && g.armed && !g.resolved && !g.go && !g.write && !(S.whyT > 0) && S.jumpT < 0; }, null, { timeout: 90000, polling: 50 });
  const between = () => page.waitForFunction(() => { const S = window.NR; return S.mode === 'ride' && !S.activeFork && !(S.whyT > 0) && S.jumpT < 0 && S.duckT < 0; }, null, { timeout: 90000, polling: 50 });
  const rightLane = () => page.evaluate(() => { const S = window.NR, g = S.activeFork; if (g && g.posts) { const p = g.posts.find(q => q.oi === g.fork.a); if (p) S.lane = p.lane; } });
  return { page, stroke, st, fork, between, rightLane };
}

const { page, stroke, st, fork, between, rightLane } = await ride();
const shot = async name => { if (shotDir) { fs.mkdirSync(shotDir, { recursive: true }); await page.screenshot({ path: path.join(shotDir, name + '.png') }); } };

// 4. between forks: taps and sideways swipes steer, down ducks, a full swipe up jumps
await between();
{ const a = await st(); await stroke(300, 500, 0, 0, 0, 0); const b = await st(); await stroke(90, 500, 0, 0, 0, 0); const c = await st();
  check(b.lane === Math.min(2, a.lane + 1) && c.lane === Math.max(0, b.lane - 1), `a tap on the right half then the left half steers (lane ${a.lane} -> ${b.lane} -> ${c.lane})`);
  await stroke(250, 500, -70, 4); const d = await st(); await stroke(150, 500, 70, -4); const e = await st();
  check(d.lane === Math.max(0, c.lane - 1) && e.lane === Math.min(2, d.lane + 1), `a swipe left then right steers (lane ${c.lane} -> ${d.lane} -> ${e.lane})`); }
await between();
{ const a = await st(); await stroke(200, 520, 3, -20, 60, 3); const b = await st();
  check(b.lane === a.lane && b.jumpT >= 0, `between forks a short flick up (20 px) jumps and does not steer (lane ${a.lane} -> ${b.lane}, jumpT ${b.jumpT.toFixed ? b.jumpT.toFixed(2) : b.jumpT})`); }
await page.waitForTimeout(900); await between();
{ await stroke(200, 420, 2, 60); const b = await st(); check(b.duckT >= 0, `a swipe down ducks (duckT ${(+b.duckT).toFixed(2)})`); }

// 1. the Go button
await fork(); await rightLane(); await page.waitForTimeout(250);
{ const a = await st(); await shot('fork-go-button');
  if (check(!!a.btn && a.btn.on && a.btn.op > 0.9 && a.btn.h >= 44 && a.btn.w >= 88, `the Go button is up at a waiting fork (${JSON.stringify(a.btn)})`)) {
    await stroke(a.btn.x, a.btn.y, 0, 0, 0, 0); const b = await st(); await page.waitForTimeout(700); const c = await st();
    check(b.go && b.lane === a.lane, `a tap on Go is go and does not steer (go ${b.go}, lane ${a.lane} -> ${b.lane})`);
    check(c.slow > a.slow + 0.1 || c.slow > 0.8, `the bike speeds up after Go (pace ${a.slow} -> ${c.slow}, target ${b.slowTarget})`);
    check(!!c.btn && !c.btn.on, 'the Go button goes once he has said go');
  } }

// 2. a swipe up at a fork, read while the finger is still down
await page.waitForFunction(() => !window.NR.activeFork); await fork(); await rightLane(); await page.waitForTimeout(250);
{ const a = await st(); const mid = await stroke(200, 520, 4, -34, 80, 4, st); const b = await st();
  check(mid.go && mid.lane === a.lane, `a swipe up of 34 px is go while the finger is still down (go ${mid.go}), lane ${a.lane} -> ${mid.lane}`);
  check(b.jumpT < 0, 'and it does not jump at a fork'); }

// 3. a short flick up at a fork
await page.waitForFunction(() => !window.NR.activeFork); await fork(); await rightLane(); await page.waitForTimeout(250);
{ const a = await st(); await stroke(100, 520, 3, -20, 60, 3); const b = await st();
  check(b.go && b.lane === a.lane, `a short flick up (20 px) on the left half at a fork is go and does not steer (go ${b.go}, lane ${a.lane} -> ${b.lane})`); }

// 5. no go at all: the bike waits out the reading budget
await page.waitForFunction(() => !window.NR.activeFork); await fork(); await rightLane();
{ const r = await page.evaluate(() => new Promise(res => { const S = window.NR, g = S.activeFork; let min = 1; const t = setInterval(() => { min = Math.min(min, S.slow); if (g.resolved || S.mode !== 'ride') { clearInterval(t); res({ legT: +g.legT.toFixed(2), budget: g.budget, go: !!g.go, minPace: +min.toFixed(2) }); } }, 30); }));
  check(!r.go && r.legT >= r.budget, `with no go the signs stay legible for the budget (${r.legT} s of ${r.budget} s, slowest pace ${r.minPace})`); }

// the why card: Ride on
if (!old) {
  await page.waitForFunction(() => !window.NR.activeFork); await fork();
  await page.evaluate(() => { const S = window.NR, g = S.activeFork, p = g.posts.find(q => q.oi !== g.fork.a); S.lane = p.lane; window.NRgo(); });   // a wrong sign, and go
  await page.waitForFunction(() => window.NR.whyT > 0, null, { timeout: 30000, polling: 50 }); await page.waitForTimeout(300);
  const a = await st(); await shot('why-ride-on');
  if (check(a.btn.on && /Ride on/.test(a.btn.text), `under the why card the button says Ride on (${a.btn.text})`)) { await stroke(a.btn.x, a.btn.y, 0, 0, 0, 0); const b = await st(); check(!b.why && b.lane === a.lane, `a tap on it ends the card and does not steer (why ${b.why}, lane ${a.lane} -> ${b.lane})`); }
}
log(errors.length ? 'page errors: ' + errors.join(' | ') : 'no page errors');
log(old ? 'old build: reported only' : fails.length ? `${fails.length} FAILED` : 'all checks passed');
await browser.close();
process.exit(!old && (fails.length || errors.length) ? 1 : 0);
