// End-to-end check in a real Chromium. Serves this repo (and the portfolio, as the
// reference) from in-process static servers, drives the demo and writes screenshots
// to test/out/. Run: npm run e2e
import * as playwright from 'playwright-core';
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'test/out');
await mkdir(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.ttf': 'font/ttf', '.svg': 'image/svg+xml', '.json': 'application/json' };
function serve(dir) {
  const server = http.createServer(async (req, res) => {
    let file = path.join(dir, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!file.startsWith(dir)) { res.writeHead(403).end(); return; }
    if (file.endsWith('/')) file += 'index.html';
    try { const body = await readFile(file); res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' }).end(body); }
    catch { res.writeHead(404).end('not found'); }
  });
  return new Promise(r => server.listen(0, '127.0.0.1', () => r({ server, url: `http://127.0.0.1:${server.address().port}` })));
}

const pkg = await serve(root);
// Set PORTFOLIO_PUBLIC_DIR to the portfolio's public folder to compare with the original.
const portfolioDir = process.env.PORTFOLIO_PUBLIC_DIR;
const ref = portfolioDir && existsSync(portfolioDir) ? await serve(portfolioDir) : null;
// E2E_BROWSER=firefox runs the same checks in Firefox.
const browserName = process.env.E2E_BROWSER || 'chromium';
const browser = await playwright[browserName].launch({ headless: true });
console.log('browser:', browserName);
const results = [];
class Skip extends Error {}
const check = async (name, fn) => {
  try { await fn(); results.push(['PASS', name]); console.log('PASS', name); }
  catch (error) {
    if (error instanceof Skip) { results.push(['SKIP', name]); console.log('SKIP', name, '-', error.message); return; }
    results.push(['FAIL', name, error.message]); console.log('FAIL', name, '\n   ', error.message.split('\n').slice(0, 6).join(' | '));
  }
};
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function openDemo(context, page = '/demo/') {
  const tab = await context.newPage();
  const problems = [];
  tab.on('pageerror', e => problems.push('pageerror: ' + e.message));
  tab.on('console', m => { if (m.type() === 'error') problems.push('console: ' + m.text()); });
  tab.on('response', r => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });
  await tab.addInitScript(() => {
    window.__animeCompanionSoundLog = [];
    window.__entrances = [];
    new MutationObserver(records => { for (const r of records) for (const n of r.addedNodes) if (n.classList?.contains('ac-entrance')) window.__entrances.push({ kind: n.className.replace('ac-entrance', '').trim(), character: window.animeCompanion?.character }); })
      .observe(document, { childList: true, subtree: true });
  });
  await tab.goto(pkg.url + page);
  return { tab, problems };
}
const state = tab => tab.evaluate(() => { const h = document.querySelector('.ac-companion'); const m = /translate3d\(([-\d.]+)px, ?([-\d.]+)px/.exec(h?.style.transform || ''); return { state: h?.dataset.state, visible: h?.classList.contains('is-visible'), x: m ? +m[1] : null, y: m ? +m[2] : null, entering: h?.classList.contains('is-entering'), gate: h?.querySelector('.ac-entrance')?.className || null, reply: h?.querySelector('.ac-reply')?.textContent, parent: h?.parentElement?.tagName, docked: h?.classList.contains('is-docked') }; });

// ---------- desktop ----------
const desk = await browser.newContext({ viewport: { width: 2024, height: 1128 } });
const { tab, problems } = await openDemo(desk);

let mine, theirs, mineEarly;
const readGate = () => {
  const pick = (el, keys) => el ? Object.fromEntries(keys.map(k => [k, getComputedStyle(el)[k]])) : null;
  const gate = document.querySelector('.ac-entrance.gate, .bleach-entrance.senkaimon');
  const door = gate?.querySelector('.ac-gate-left, .gate-left');
  return {
    gate: pick(gate, ['width', 'height', 'left', 'top', 'borderTopWidth', 'borderLeftColor', 'backgroundColor', 'boxShadow', 'transform', 'animationName', 'animationDuration']),
    door: pick(door, ['width', 'borderLeftColor', 'backgroundImage', 'animationDuration', 'animationTimingFunction', 'animationFillMode']),
  };
};
await check('entrance gate plays on load', async () => {
  await tab.waitForSelector('.ac-companion.is-visible .ac-entrance.gate', { timeout: 5000 });
  mineEarly = await tab.evaluate(readGate);
  await sleep(650);
  await tab.screenshot({ path: `${out}/01-entrance.png`, clip: { x: 0, y: 40, width: 300, height: 240 } });
});


await check('gate and sprite styles match the portfolio original', async () => {
  mine = mineEarly;
  assert.ok(mine.gate, 'gate on demo');
  if (!ref) return;
  const rt = await desk.newPage();
  await rt.goto(ref.url + '/test/index.html');
  await rt.waitForSelector('.bleach-entrance.senkaimon', { timeout: 8000 });
  theirs = await rt.evaluate(readGate);
  await sleep(650);
  const box = await rt.evaluate(() => { const r = document.querySelector('.soul-cursor').getBoundingClientRect(); return { x: r.x, y: r.y }; });
  await rt.screenshot({ path: `${out}/01-entrance-portfolio.png`, clip: { x: Math.max(0, box.x - 150), y: Math.max(0, box.y - 120), width: 300, height: 240 } });
  await rt.close();
  for (const part of ['gate', 'door']) for (const [k, v] of Object.entries(theirs[part])) {
    if (k === 'animationName') continue; // renamed with the ac- prefix
    assert.equal(mine[part][k], v, `${part}.${k}: package ${mine[part][k]} vs portfolio ${v}`);
  }
});

const frozen = () => {
  const el = document.querySelector('.ac-entrance, .bleach-entrance');
  if (!el) return null;
  for (const a of el.getAnimations({ subtree: true })) { a.pause(); a.currentTime = 800; }
  const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
  return { w: Math.round(r.width), h: Math.round(r.height), clip: cs.clipPath, bg: cs.backgroundImage === 'none' ? cs.backgroundColor : cs.backgroundImage };
};
await check('all three entrances match the portfolio original in size and shape', async () => {
  if (!ref) throw new Skip('set PORTFOLIO_PUBLIC_DIR to compare with the original');
  for (const [id, kind] of [['ichigo', 'gate'], ['grimmjow', 'rift'], ['uryu', 'star']]) {
    const a = await desk.newPage();
    await a.addInitScript(id => localStorage.setItem('anime-companion:character', id), id);
    await a.goto(pkg.url + '/demo/');
    await a.waitForSelector(`.ac-entrance.${kind}`, { state: 'attached', timeout: 6000 });
    const mine = await a.evaluate(frozen);
    await a.close();
    const b = await desk.newPage();
    await b.addInitScript(id => localStorage.setItem('vasu-bleach-character', id), id);
    await b.goto(ref.url + '/test/index.html');
    await b.waitForSelector('.bleach-entrance', { state: 'attached', timeout: 8000 });
    const theirs = await b.evaluate(frozen);
    await b.close();
    assert.deepEqual(mine, theirs, `${kind}: package ${JSON.stringify(mine)} vs portfolio ${JSON.stringify(theirs)}`);
  }
});

await check('follows the pointer, runs, then stops short of it', async () => {
  await tab.waitForFunction(() => !document.querySelector('.ac-companion').classList.contains('is-entering'), null, { timeout: 4000 });
  for (let i = 0; i <= 20; i++) { await tab.mouse.move(200 + i * 25, 600 - i * 10); await sleep(16); }
  await sleep(120);
  const mid = await state(tab);
  assert.equal(mid.state, 'run', 'running while chasing');
  await tab.screenshot({ path: `${out}/02-run.png`, clip: { x: Math.max(0, mid.x - 120), y: Math.max(0, mid.y - 100), width: 240, height: 200 } });
  await tab.waitForFunction(() => document.querySelector('.ac-companion').dataset.state === 'rest', null, { timeout: 10000 });
  const end = await state(tab);
  const d = Math.hypot(end.x - 700, end.y - 400);
  assert.ok(d > 60 && d < 100, `rests ~80px from the pointer (was ${d.toFixed(0)})`);
});

await check('greets when clicked', async () => {
  const s = await state(tab);
  await tab.mouse.click(s.x, s.y);
  await sleep(100);
  const g = await state(tab);
  assert.equal(g.state, 'wave'); assert.equal(g.reply, 'Hey!');
  await tab.screenshot({ path: `${out}/03-greet.png`, clip: { x: g.x - 120, y: g.y - 100, width: 240, height: 200 } });
  const effects = await tab.locator('.ac-effect').count();
  assert.equal(effects, 0, 'clicking the character does not attack');
});

await check('attacks where the page is clicked, with the slash sound', async () => {
  await sleep(1700);
  await tab.mouse.click(1500, 300);
  await tab.waitForSelector('.ac-effect[data-effect=ichigo]', { timeout: 2000 });
  const s = await state(tab);
  assert.equal(s.state, 'attack');
  await sleep(120);
  await tab.screenshot({ path: `${out}/04-attack.png`, clip: { x: s.x - 250, y: s.y - 200, width: 760, height: 400 } });
  const log = await tab.evaluate(() => window.__animeCompanionSoundLog);
  assert.ok(log.includes('slash'), 'slash sound played: ' + JSON.stringify(log));
});

await check('parks in a corner, sits, then sleeps', async () => {
  await tab.mouse.move(1500, 900);
  await sleep(5000);
  await tab.waitForFunction(() => document.querySelector('.ac-companion').dataset.state === 'sit', null, { timeout: 10000 });
  const p = await state(tab);
  assert.ok(Math.abs(p.y - (1128 - 36)) < 2 && (Math.abs(p.x - 34) < 2 || Math.abs(p.x - (2024 - 34)) < 2), `at a corner (${p.x},${p.y})`);
  await tab.waitForFunction(() => document.querySelector('.ac-companion').dataset.state === 'sleep', null, { timeout: 7000 });
  const z = await state(tab);
  await tab.screenshot({ path: `${out}/05-sleep.png`, clip: { x: z.x - 150, y: z.y - 120, width: 184, height: 156 } });
});

await check('every character loads, enters through its own gate and attacks', async () => {
  const pack = await tab.evaluate(async () => (await import('/packs/bleach/index.js')).default.characters);
  const ids = Object.keys(pack);
  assert.equal(ids.length, 16);
  for (const [i, id] of ids.entries()) {
    await tab.evaluate(id => window.animeCompanion.setCharacter(id), id);
    await tab.waitForFunction(id => window.animeCompanion.character === id, id, { timeout: 6000 });
    const s = await state(tab);
    const seen = await tab.evaluate(id => window.__entrances.filter(e => e.character === id).map(e => e.kind), id);
    assert.ok(seen.includes(pack[id].entrance), `${id} entrance ${pack[id].entrance}, got ${JSON.stringify(seen)}`);
    if (['grimmjow', 'uryu'].includes(id)) { await sleep(500); await tab.screenshot({ path: `${out}/06-entrance-${pack[id].entrance}.png`, clip: { x: Math.max(0, s.x - 150), y: s.y - 120, width: 300, height: 220 } }); }
    await tab.mouse.click(1000, 200 + (i % 4) * 120);
    await tab.waitForSelector(`.ac-effect[data-effect="${id}"]`, { timeout: 2000 });
    await sleep(60);
  }
  const log = await tab.evaluate(() => window.__animeCompanionSoundLog);
  assert.ok(log.filter(n => n === 'arrive').length >= 15, 'arrive sound on each switch: ' + log.filter(n => n === 'arrive').length);
  assert.ok(log.filter(n => n === 'slash').length >= 16, 'slash sound per attack');
});

await check('the chosen character survives a reload', async () => {
  await tab.evaluate(() => window.animeCompanion.setCharacter('byakuya'));
  await tab.waitForFunction(() => window.animeCompanion.character === 'byakuya');
  await tab.reload();
  await tab.waitForFunction(() => window.animeCompanion?.character === 'byakuya' && document.querySelector('.ac-companion.is-visible'), null, { timeout: 5000 });
});

await check('steps aside and waits beside an open dialog', async () => {
  await sleep(1800);
  await tab.mouse.move(1000, 560); await sleep(1500);
  await tab.click('#open');
  await sleep(1500);
  const s = await state(tab);
  assert.equal(s.parent, 'DIALOG'); assert.ok(s.docked);
  const rect = await tab.evaluate(() => document.querySelector('dialog').getBoundingClientRect().toJSON());
  assert.ok(s.x < rect.left || s.x > rect.right || s.y < rect.top || s.y > rect.bottom, 'outside the dialog box');
  await tab.screenshot({ path: `${out}/07-dialog.png` });
  await tab.click('#close');
  await sleep(300);
  const after = await state(tab);
  assert.equal(after.parent, 'BODY'); assert.ok(!after.docked);
});

await check('picker opens, switches character, and closes on Escape', async () => {
  await tab.click('.ac-menu > summary');
  await tab.waitForSelector('.ac-drawer', { state: 'visible' });
  await tab.click('.ac-roster button[data-character="toshiro"]');
  await tab.waitForFunction(() => window.animeCompanion.character === 'toshiro', null, { timeout: 5000 });
  assert.equal(await tab.textContent('.ac-name'), 'Tōshirō');
  await sleep(1700);
  await tab.screenshot({ path: `${out}/08-picker.png`, clip: { x: 2024 - 420, y: 0, width: 420, height: 560 } });
  await tab.keyboard.press('Escape');
  assert.equal(await tab.evaluate(() => document.querySelector('.ac-menu').open), false);
  const log = await tab.evaluate(() => window.__animeCompanionSoundLog);
  assert.ok(log.includes('shing') && log.includes('hover'), 'picker sounds: ' + JSON.stringify([...new Set(log)]));
});

await check('the whole demo page at 2024x1128', async () => {
  await tab.mouse.move(1300, 640); await sleep(1500);
  await tab.screenshot({ path: `${out}/09-demo.png` });
});

await check('destroy() leaves nothing behind', async () => {
  const left = await tab.evaluate(async () => {
    window.animeCompanion.destroy();
    document.dispatchEvent(new PointerEvent('pointermove', { clientX: 300, clientY: 300, pointerType: 'mouse', bubbles: true }));
    document.dispatchEvent(new PointerEvent('pointerdown', { clientX: 300, clientY: 300, button: 0, bubbles: true }));
    await new Promise(r => setTimeout(r, 600));
    return { nodes: document.querySelectorAll('.ac-root,.ac-effect').length, style: !!document.querySelector('style[data-anime-companion]') };
  });
  assert.deepEqual(left, { nodes: 0, style: false });
});

await check('mounts with a root-relative assetBase', async () => {
  const ok = await tab.evaluate(async () => {
    const { mount } = await import('/src/index.js');
    const pack = (await import('/packs/bleach/index.js')).default;
    window.animeCompanion = mount({ characters: { characters: pack.characters }, assetBase: '/packs/bleach/sprites/' });
    for (let i = 0; i < 50 && !document.querySelector('.ac-companion.is-visible'); i++) await new Promise(r => setTimeout(r, 100));
    return !!document.querySelector('.ac-companion.is-visible');
  });
  assert.ok(ok, 'visible');
  await sleep(1800);
  await tab.mouse.click(900, 400);
  await tab.waitForSelector('.ac-effect', { timeout: 3000 });
  await tab.evaluate(() => window.animeCompanion.destroy());
});

await check('no 404s, page errors or console errors on the demo', async () => {
  assert.deepEqual(problems, []);
});
await tab.close();

// ---------- one script tag ----------
await check('auto.js mounts from a single script tag; data-character is the first-visit default', async () => {
  const fresh = await browser.newContext({ viewport: { width: 2024, height: 1128 } });
  const { tab: t, problems: p } = await openDemo(fresh, '/test/auto.html');
  await t.waitForSelector('.ac-companion.is-visible', { state: 'attached', timeout: 5000 });
  await t.waitForFunction(() => window.animeCompanion?.character === 'rukia');
  await t.mouse.click(900, 500);
  await t.waitForSelector('.ac-effect[data-effect=rukia]', { timeout: 3000 });
  await sleep(150);
  await t.screenshot({ path: `${out}/10-auto.png` });
  await t.evaluate(() => window.animeCompanion.setCharacter('renji'));
  await t.waitForFunction(() => window.animeCompanion.character === 'renji');
  await t.reload();
  await t.waitForFunction(() => window.animeCompanion?.character === 'renji', null, { timeout: 5000 });
  assert.deepEqual(p, []);
  await fresh.close();
});
await desk.close();

// ---------- a host page with aggressive global CSS ----------
await check('looks and works the same on a page with hostile global CSS', async () => {
  const c = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const { tab: t, problems: p } = await openDemo(c, '/test/hostile.html');
  await t.waitForSelector('.ac-entrance.gate', { state: 'attached', timeout: 5000 });
  const sizes = await t.evaluate(() => { const s = document.querySelector('.ac-sprite').getBoundingClientRect(); const g = document.querySelector('.ac-entrance').getBoundingClientRect(); return { sprite: Math.round(s.width), gateW: Math.round(g.width) }; });
  assert.ok(sizes.sprite > 35 && sizes.sprite < 60, 'sprite size ' + sizes.sprite);
  await sleep(1800);
  await t.mouse.click(900, 400);
  await t.waitForSelector('.ac-effect', { state: 'attached', timeout: 3000 });
  await t.click('.ac-menu > summary');
  await sleep(200);
  await t.screenshot({ path: `${out}/12-hostile-css.png` });
  const card = await t.evaluate(() => { const r = document.querySelector('.ac-drawer').getBoundingClientRect(); return { w: Math.round(r.width), art: parseFloat(getComputedStyle(document.querySelector('.ac-art')).width) }; });
  assert.ok(card.w <= 340 && card.w > 300 && card.art === 140, 'picker layout ' + JSON.stringify(card));
  const chip = await t.evaluate(() => getComputedStyle(document.querySelector('.ac-chip-name')).fontSize);
  assert.equal(chip, '12px', 'chip label size');
  assert.deepEqual(p, []);
  await c.close();
});

// ---------- phone ----------
await check('tap to attack on a touch phone viewport', async () => {
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, deviceScaleFactor: 2, ...(browserName === 'firefox' ? {} : { isMobile: true }) });
  const { tab: t, problems: p } = await openDemo(phone);
  await t.waitForSelector('.ac-companion.is-visible', { state: 'attached', timeout: 5000 });
  await sleep(1800);
  await t.touchscreen.tap(300, 600);
  await t.waitForSelector('.ac-effect', { timeout: 3000 });
  await sleep(120);
  await t.screenshot({ path: `${out}/11-phone.png` });
  assert.deepEqual(p, []);
  await phone.close();
});

await check('reduced motion hides the companion', async () => {
  const calm = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  const { tab: t } = await openDemo(calm);
  await sleep(1500);
  const display = await t.evaluate(() => getComputedStyle(document.querySelector('.ac-companion')).display);
  assert.equal(display, 'none');
  await calm.close();
});

await browser.close();
pkg.server.close(); ref?.server.close();
const failed = results.filter(r => r[0] === 'FAIL');
const skipped = results.filter(r => r[0] === 'SKIP').length;
console.log(`\n${results.length - failed.length - skipped}/${results.length} passed${skipped ? `, ${skipped} skipped` : ''}`);
if (failed.length) process.exit(1);
