// A phone's ride in real time, on the GPU: frame times, draw calls, where the main thread's time goes. The page is a phone
// (touch, isMobile, device pixel ratio 3) and the main thread is slowed with Chrome's CPU throttle (--throttle 4 is about a
// mid-range phone against this laptop, 6 a slow one). The GPU is the laptop's own: a phone's fill rate cannot be emulated, so
// read the numbers as "what the page asks for", not as what a phone gives.
// The ride is real (requestAnimationFrame, the game's own loop); a small autopilot keeps the lamp up and rides the right sign.
// One headless browser at a time: flock /tmp/nachtrit-browser.lock node qa/dt/phone-perf.mjs
// usage: node qa/dt/phone-perf.mjs [--base http://127.0.0.1:8787/index.html] [--level 11] [--throttle 4] [--secs 25]
//                                  [--w 390 --h 844 --dsf 3] [--profile] [--query 'q=low'] [--desktop] [--shot file.png]
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const argv = process.argv.slice(2), val = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; }, has = k => argv.includes('--' + k);
const base = val('base', 'http://127.0.0.1:8787/index.html'), level = +val('level', 11), throttle = +val('throttle', 4), secs = +val('secs', 25);
const desktop = has('desktop'), w = +val('w', desktop ? 1280 : 390), h = +val('h', desktop ? 800 : 844), dsf = +val('dsf', desktop ? 1 : 3), query = val('query', '');
const START = { v: 1, ride: 6, stars: { 1: 3, 2: 3, 3: 2, 4: 3, 5: 1, 6: 2, 7: 3, 8: 2, 9: 3, 10: 3, 11: 2 }, scores: {}, flags: { intro: 1, taught: 1, go: 1, lamphint: 1, jump: 1, duck: 1, unlock: 1 },
  settings: { voice: 0, ambience: 0 }, items: {}, rules: {}, purse: 0, inv: {} };
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--headless=new', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=gl', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: !desktop, isMobile: !desktop, deviceScaleFactor: dsf }); page.setDefaultTimeout(120000);
const errors = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
await page.goto(base.replace(/index\.html.*$/, 'voice/ids.json'));
await page.evaluate(s => { localStorage.clear(); localStorage.setItem('nachtrit.save', JSON.stringify(s)); }, START);
await page.goto(base + (query ? '?' + query : ''));
await page.waitForFunction(() => window.NR && !document.getElementById('go').disabled);
const cdp = await page.context().newCDPSession(page);
if (throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  if (has('no-auto')) await page.evaluate(() => { window.NRnoAutoDPR = true; });
await page.evaluate(id => { window.goLevel(id); }, level);
await page.click('#m_go');
await page.waitForFunction(() => window.NR.mode === 'ride');
await page.evaluate(() => {
  const F = window.__F = { d: [], on: false, long: [], t0: 0 }; let last = 0;
  const f = t => { if (F.on && last) { F.d.push(t - last); if (t - last > 100) F.long.push([+((t - F.t0) / 1000).toFixed(1), Math.round(t - last), window.NRinfo().dpr, Math.round(window.NR.dist)]); } last = t; requestAnimationFrame(f); }; requestAnimationFrame(f);
  setInterval(() => { const S = window.NR; if (S.mode !== 'ride') return; S.lamp = Math.max(S.lamp, 70); const g = S.activeFork; if (g && !g.resolved && g.posts) { const p = g.posts.find(q => q.oi === g.fork.a); if (p) S.lane = p.lane; } }, 150);
});
await page.waitForTimeout(3500);   // the first seconds compile; the game's own meter skips them too
if (has('profile')) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); }
const bcdp = await browser.newBrowserCDPSession();
const cpuNow = async () => { const { processInfo } = await bcdp.send('SystemInfo.getProcessInfo'); const o = { renderer: 0, GPU: 0 }; for (const p of processInfo) if (p.type in o) o[p.type] += p.cpuTime; return o; };   // CPU seconds used so far, per kind of process
const cpu0 = await cpuNow();
await page.evaluate(() => { window.__F.d.length = 0; window.__F.t0 = performance.now(); window.__F.on = true; });
const samples = []; const callsOf = () => page.evaluate(() => new Promise(res => { const inf = window.NRpost().renderer.info; requestAnimationFrame(() => { inf.autoReset = false; inf.reset(); requestAnimationFrame(() => { const n = inf.render.calls, t = inf.render.triangles; inf.autoReset = true; res([n, t]); }); }); }));
for (let t = 0; t < secs; t += 2.5) { await page.waitForTimeout(2500); const [c2, t2] = await callsOf(); samples.push({ calls: c2, tris: t2, dpr: await page.evaluate(() => window.NRinfo().dpr) }); }
const res = await page.evaluate(() => { window.__F.on = false; const d = window.__F.d.slice().sort((a, b) => a - b), n = d.length, sum = d.reduce((a, b) => a + b, 0), i = window.NRinfo(), P = window.NRpost(), c = P.renderer.domElement;
  return { frames: n, avgMs: +(sum / n).toFixed(1), fps: +(1000 * n / sum).toFixed(1), p50: +d[n >> 1].toFixed(1), p95: +d[Math.floor(n * 0.95)].toFixed(1), p99: +d[Math.floor(n * 0.99)].toFixed(1), max: +d[n - 1].toFixed(1), over33: d.filter(x => x > 33.4).length, over50: d.filter(x => x > 50).length,
    long: JSON.stringify(window.__F.long), dpr: i.dpr, post: i.post, bloom: !!(P.bloomPass && P.bloomPass.enabled), canvas: c.width + 'x' + c.height, geometries: i.geometries, textures: i.textures, programs: i.programs, quality: window.NRquality ? window.NRquality() : null, dist: Math.round(window.NR.dist), mode: window.NR.mode }; });
const cpu1 = await cpuNow();
// CPU time per frame does not depend on how busy the laptop is (frames a second does): the page's process, and Chrome's GPU process
res.pageCpuMsPerFrame = +(1000 * (cpu1.renderer - cpu0.renderer) / res.frames).toFixed(2); res.gpuProcCpuMsPerFrame = +(1000 * (cpu1.GPU - cpu0.GPU) / res.frames).toFixed(2);
let prof = null;
if (has('profile')) {
  const { profile } = await cdp.send('Profiler.stop'); const self = new Map(), dt = profile.timeDeltas, byId = new Map(profile.nodes.map(n => [n.id, n])); let total = 0;
  profile.samples.forEach((id, k) => { const n = byId.get(id), f = n.callFrame, key = `${f.functionName || '(anon)'} ${(f.url || '').split('/').pop().split('?')[0]}:${f.lineNumber + 1}`; self.set(key, (self.get(key) || 0) + dt[k]); total += dt[k]; });
  prof = [...self].sort((a, b) => b[1] - a[1]).slice(0, 28).map(([k, v]) => `${(v / 1000).toFixed(0).padStart(6)} ms ${(100 * v / total).toFixed(1).padStart(5)}%  ${k}`);
}
if (val('shot')) await page.screenshot({ path: val('shot') });
const calls = samples.map(s => s.calls), tris = samples.map(s => s.tris);
if (has('brief')) console.log(`BRIEF L${level} x${throttle} ${query || '-'}: fps ${res.fps} p95 ${res.p95} max ${res.max} >50ms ${res.over50} | page CPU ${res.pageCpuMsPerFrame} ms/frame, GPU process ${res.gpuProcCpuMsPerFrame}, in-page ${res.quality ? res.quality.cpuMs : '?'} | calls avg ${Math.round(calls.reduce((a, b) => a + b, 0) / calls.length)} max ${Math.max(...calls)} tris max ${Math.max(...tris)} | dpr ${samples.map(s => s.dpr).join(',')} bloom ${res.bloom} ${res.quality ? 'steps ' + res.quality.steps.join('>') : ''} long ${res.long} err ${errors.length}`);
else console.log(JSON.stringify({ level, throttle, view: `${w}x${h}@${dsf}`, query, ...res, callsMax: Math.max(...calls), callsAvg: Math.round(calls.reduce((a, b) => a + b, 0) / calls.length), trisMax: Math.max(...tris), dprTrail: samples.map(s => s.dpr).join(','), errors }, null, 1));
if (prof) console.log(prof.join('\n'));
await browser.close();
if (val('json')) fs.writeFileSync(val('json'), JSON.stringify({ res, samples, errors }));
