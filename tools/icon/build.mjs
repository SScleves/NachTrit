// Writes the home-screen icons from tools/icon/draw.js: a headless browser draws each size on a canvas and the PNG is saved
// to assets/icon/. The files are committed; run this again only after a change to draw.js. No network, no other files.
// usage: flock /tmp/nachtrit-browser.lock node tools/icon/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const here = path.dirname(new URL(import.meta.url).pathname), out = path.join(here, '..', '..', 'assets', 'icon');
fs.mkdirSync(out, { recursive: true });
const SIZES = [['icon-192.png', 192, false], ['icon-512.png', 512, false], ['icon-maskable-512.png', 512, true], ['apple-touch-icon.png', 180, false], ['favicon-32.png', 32, false]];
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
await page.setContent('<!doctype html><canvas id="c"></canvas>');
await page.addScriptTag({ content: fs.readFileSync(path.join(here, 'draw.js'), 'utf8') });
for (const [name, size, maskable] of SIZES) {
  const url = await page.evaluate(([size, maskable]) => {
    const c = document.getElementById('c'); c.width = c.height = size;
    const g = c.getContext('2d'); g.clearRect(0, 0, size, size); window.drawIcon(g, size, maskable);
    return c.toDataURL('image/png');
  }, [size, maskable]);
  fs.writeFileSync(path.join(out, name), Buffer.from(url.split(',')[1], 'base64'));
  console.log(path.join(out, name), size, maskable ? 'maskable' : '');
}
await browser.close();
