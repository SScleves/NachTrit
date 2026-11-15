// The Amsterdam ending on the real GPU (PLAN.md phase 5 item 3): every panel's shot held at a few times through ?ending=N&t=S,
// one headless Chrome at a time (wrap the call in flock /tmp/nachtrit-browser.lock), a screenshot each, the draw calls and the
// frame's luma beside it, and a contact sheet. Two more jobs: 'paid' shoots panel 8 with the shop's Tikkie flag set, 'flow'
// rides level 130 with the always-right bot (qa/lampbot.js) and checks that delivering it starts the ending before the end card
// and records it in the save, and that the map then has the link to watch it again.
// usage: node qa/dt/ending-shots.mjs [--base http://127.0.0.1:8781/index.html] [--panels 1-13] [--times 1.5,5] [--w 1280 --h 800]
//                                    [--jobs shots,paid,flow] [--out dir]
// Writes <out>/e<N>-t<T>.png, <out>/sheet.png, <out>/report.json. Exit 1 on a page error, a missing shot or 600+ draw calls.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const argv = process.argv.slice(2), val = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const range = s => s.split(',').flatMap(p => { const [a, b] = p.split('-').map(Number); return b ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : [a]; });
const base = val('base', 'http://127.0.0.1:8781/index.html'), panels = range(val('panels', '1-13')), times = val('times', '1.5,5').split(',').map(Number);
const W = +val('w', 1280), H = +val('h', 800), jobs = val('jobs', 'shots,paid,flow').split(',');
const out = val('out', `qa/out/ending/${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}`);
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--headless=new', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=gl'] });
const rows = []; let fails = 0;
async function shoot(n, t, save, tag) {
  const page = await browser.newPage({ viewport: { width: W, height: H } }), errors = [];
  page.on('pageerror', e => errors.push('page: ' + String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errors.push(`http ${r.status()}: ${r.url()}`); });
  await page.addInitScript(s => { try { localStorage.setItem('nachtrit.intro', '1'); if (s) localStorage.setItem('nachtrit.save', JSON.stringify(s)); } catch (e) {} }, save || null);
  await page.goto(`${base}?ending=${n}&t=${t}&renderer=webgl&gpu=low`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForFunction(() => window.NRW && document.body.classList.contains('cine'), null, { timeout: 120000 }).catch(() => errors.push('harness: the shot never started'));
  await page.waitForTimeout(1500);
  const file = path.join(out, `e${n}${tag || ''}-t${t}.png`);
  await page.screenshot({ path: file });
  const p = await page.evaluate(() => { const info = NRpost().renderer.info, was = info.autoReset; info.autoReset = false; info.reset(); NRW.render(); const calls = info.render.calls; info.autoReset = was; return { calls, luma: NRbright(), caption: document.getElementById('pixtext').textContent, nl: document.getElementById('pixnl').textContent, dogs: !!(NRbike().dogs && NRbike().dogs.visible), err: document.getElementById('err').textContent.trim() }; }).catch(e => ({ error: String(e) }));
  const fail = [];
  if (errors.length) fail.push(errors.length + ' error(s)');
  if (p.error) fail.push(p.error);
  if (p.err) fail.push('err box: ' + p.err.slice(0, 120));
  if (p.calls >= 600) fail.push(`${p.calls} draw calls`);
  if (fail.length) fails++;
  rows.push({ n, t, tag: tag || '', file, ...p, fail, errors });
  console.log(`e${String(n).padEnd(2)}${tag || ''} t=${t}  calls ${String(p.calls).padStart(3)}  luma ${String(p.luma).padStart(3)}  dogs ${p.dogs ? 'on ' : 'off'}  ${fail.length ? 'FAIL: ' + fail.join('; ') : 'ok'}  | ${(p.caption || '').slice(0, 60)}`);
  for (const e of errors.slice(0, 4)) console.log('      ' + e.slice(0, 240));
  await page.close();
}
try {
  if (jobs.includes('shots')) for (const n of panels) for (const t of times) await shoot(n, t);
  if (jobs.includes('paid')) for (const t of times) await shoot(8, t, { v: 1, ride: 0, stars: {}, scores: {}, flags: { intro: 1, tikkie: 1 }, settings: {}, items: {}, rules: {} }, '-paid');
  if (jobs.includes('flow')) {   // level 130 to the end with the bot, stepped as qa/dt/payoff-shots.mjs does it
    const page = await browser.newPage({ viewport: { width: W, height: H } }), errors = [];
    page.on('pageerror', e => errors.push('page: ' + String(e)));
    await page.addInitScript(() => {
      try { localStorage.setItem('nachtrit.intro', 'short'); localStorage.setItem('nachtrit.lamphint', '1'); localStorage.setItem('nachtrit.taught', '1'); } catch (e) {}
      let a = 7; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    });
    await page.goto(`${base}?unlock=1&shot=0&level=130&renderer=webgl&gpu=low`, { waitUntil: 'load', timeout: 180000 });
    await page.waitForFunction(() => window.NR && window.NRstep && NR.mode !== 'start', null, { timeout: 180000 });
    await page.evaluate(async () => { document.querySelectorAll('img').forEach(i => { if (i.style.zIndex === '1') i.remove(); }); eval(await (await fetch('qa/lampbot.js')).text()); window.__nl = NR.objs.some(o => o.lane === 2) ? 3 : 2; });
    const before = await page.evaluate(() => ({ seen: NRsave().flags.ending || 0 }));
    const r = await page.evaluate(() => { let n = 0; while (n < 60 * 900 && !['dead', 'cine', 'start'].includes(NR.mode)) { n++; NRstep(1, () => {}); if (n % 12 === 0 && NR.mode === 'ride') __bot(true); } return { sec: Math.round(n / 6) / 10, mode: NR.mode }; });
    await page.waitForTimeout(2500);
    const st = await page.evaluate(() => ({ delivered: document.getElementById('s_souls').textContent, stars: document.getElementById('stars').textContent, intro: document.getElementById('intro').style.display, summary: document.getElementById('summary').style.display, caption: document.getElementById('pixtext').textContent, seen: NRsave().flags.ending || 0 }));
    const f1 = path.join(out, 'flow-L130-ending.png'); await page.screenshot({ path: f1 });
    await page.keyboard.press('Escape'); await page.waitForTimeout(800);
    const after = await page.evaluate(() => ({ summary: document.getElementById('summary').style.display, intro: document.getElementById('intro').style.display, mode: NR.mode }));
    const f2 = path.join(out, 'flow-L130-endcard.png'); await page.screenshot({ path: f2 });
    await page.evaluate(() => document.getElementById('tomap').click()); await page.waitForTimeout(800);
    const btn = await page.evaluate(() => { const b = document.getElementById('endingbtn'); return { shown: !!b && b.style.display !== 'none' && b.offsetParent !== null, text: b && b.textContent }; });
    const f3 = path.join(out, 'flow-map-link.png'); await page.screenshot({ path: f3 });
    const ok = st.intro === 'flex' && st.summary === 'none' && st.seen === 1 && after.summary === 'flex' && btn.shown && !errors.length;
    if (!ok) fails++;
    console.log(`flow L130: ridden ${r.sec} s to ${r.mode}; delivered ${st.delivered} ${st.stars}; seen before ${before.seen}, after ${st.seen}; ending up ${st.intro === 'flex'} ("${st.caption.slice(0, 40)}"), end card hidden ${st.summary === 'none'}; after Escape end card ${after.summary}; map link ${btn.shown ? 'shown' : 'MISSING'} ("${btn.text}")  ${ok ? 'ok' : 'FAIL'}`);
    for (const e of errors.slice(0, 4)) console.log('      ' + e.slice(0, 240));
    rows.push({ flow: { r, before, st, after, btn, ok, files: [f1, f2, f3], errors } });
    await page.close();
  }
  const shots = rows.filter(r => r.file);
  if (shots.length) {
    const cw = 400, ch = Math.round(cw * H / W), cols = Math.max(1, times.length) * 2;
    const cells = shots.map(r => `<figure class="${r.fail.length ? 'bad' : ''}"><img src="${pathToFileURL(path.resolve(r.file)).href}"><figcaption><b>${r.n}${r.tag}</b> t=${r.t} · ${r.calls} calls · luma ${r.luma}${r.fail.length ? ' · ' + r.fail.join('; ') : ''}</figcaption></figure>`).join('');
    const html = `<!doctype html><html><body style="margin:0;background:#111;color:#ddd;font:12px system-ui,sans-serif"><div style="padding:6px 8px;font-size:14px">Nachtrit ending, ${shots.length} frames, ${W}x${H}</div><div style="display:grid;grid-template-columns:repeat(${cols},${cw}px);gap:6px;padding:0 6px 6px">${cells}</div><style>figure{margin:0} img{width:${cw}px;height:${ch}px;display:block;object-fit:cover} figcaption{padding:2px 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .bad figcaption{background:#a33;color:#fff}</style></body></html>`;
    const tmp = path.join(out, '_sheet.html'); fs.writeFileSync(tmp, html);
    const sp = await browser.newPage({ viewport: { width: cols * (cw + 6) + 6, height: 400 } });
    await sp.goto(pathToFileURL(path.resolve(tmp)).href); await sp.waitForLoadState('load');
    await sp.screenshot({ path: path.join(out, 'sheet.png'), fullPage: true }); await sp.close(); fs.unlinkSync(tmp);
  }
} finally { await browser.close(); }
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify({ base, W, H, rows }, null, 1));
console.log(`\n${rows.length} rows, ${fails} failed\nout: ${path.resolve(out)}`);
process.exit(fails ? 1 : 0);
