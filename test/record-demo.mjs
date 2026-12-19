// Records the README clip from the real demo page: node test/record-demo.mjs <out-dir>
// All action stays inside x 40-520, y 100-370, so the clip can be cropped there and enlarged.
import { chromium } from 'playwright-core';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp' };
const server = http.createServer(async (req, res) => {
  let f = path.join(root, new URL(req.url, 'http://x').pathname);
  if (f.endsWith('/')) f += 'index.html';
  try { const b = await readFile(f); res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }).end(b); }
  catch { res.writeHead(404).end(); }
});
await new Promise(r => server.listen(0, r));

const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 960, height: 540 }, recordVideo: { dir: process.argv[2] || 'test/out/video', size: { width: 960, height: 540 } } });
const t = await c.newPage();
await t.addInitScript(() => {
  try { localStorage.setItem('anime-companion:character', 'ichigo'); } catch {}
  // Headless video has no cursor: draw a soft dot where the pointer is.
  addEventListener('DOMContentLoaded', () => {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;left:0;top:0;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:#2d4bff;opacity:.55;pointer-events:none;z-index:2147483647;transform:translate(-40px,-40px)';
    document.body.append(d);
    for (const type of ['pointermove', 'pointerdown']) addEventListener(type, e => { d.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; }, { capture: true });
  });
});
const w = ms => new Promise(r => setTimeout(r, ms));
const glide = async (x0, y0, x1, y1, n = 30) => { for (let i = 0; i <= n; i++) { await t.mouse.move(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); await w(16); } };

await t.goto(`http://127.0.0.1:${server.address().port}/demo/`);
await t.evaluate(() => { document.querySelector('h1').style.fontSize = '56px'; });
await w(1900);                                   // entrance through the gate
await glide(80, 160, 300, 260); await w(1700);   // chase
for (const [x, y] of [[470, 170], [490, 300], [400, 350]]) { await t.mouse.click(x, y); await w(420); }
await w(300);
const s = await t.evaluate(() => { const m = /translate3d\(([-\d.]+)px, ?([-\d.]+)px/.exec(document.querySelector('.ac-companion').style.transform); return [+m[1], +m[2]]; });
await t.mouse.move(s[0] + 2, s[1] + 2); await t.mouse.click(s[0] + 2, s[1] + 2); await w(1200);   // greet
for (const id of ['rukia', 'grimmjow']) { await t.evaluate(id => window.animeCompanion.setCharacter(id), id); await w(1700); await t.mouse.click(480, 240); await w(650); }
await t.evaluate(() => window.animeCompanion.setCharacter('toshiro')); await w(1700); await t.mouse.click(120, 330); await w(700);
await c.close(); await b.close(); server.close();
