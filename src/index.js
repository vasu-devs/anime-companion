// anime-companion: a small animated character that follows the pointer, walks
// through an entrance gate, greets you, parks in a corner, falls asleep, and attacks
// wherever you click. Framework-free. One call mounts everything; destroy() removes it.
//
// Ported from the Bleach companion on the Vasu-Devs portfolio (soul-cursor.js,
// bleach-details.js, bleach-effects.js). Behaviour is kept as it was there.

import { createAttackQueue } from './attack-queue.js';
import { createSound } from './sound.js';
import { css } from './styles.js';

export { createAttackQueue } from './attack-queue.js';

const ENTRANCE_MS = 1600;
let styleUsers = 0, styleTag = null;
let current = null;

function addStyles() {
  if (styleUsers++ === 0) {
    styleTag = document.createElement('style');
    styleTag.dataset.animeCompanion = '';
    styleTag.textContent = css;
    document.head.append(styleTag);
  }
}
function removeStyles() {
  if (--styleUsers === 0) { styleTag?.remove(); styleTag = null; }
}

/**
 * Mount the companion.
 * @param {object} options
 * @param {{base?: string, characters: Record<string, object>}} options.characters  A character pack.
 * @param {string}  [options.assetBase]  Where the pack's sprite files are served (ends with "/"). Defaults to pack.base.
 * @param {string}  [options.character]  First-visit character id. A visitor's saved choice wins over it.
 * @param {boolean} [options.sound=true]   Synthesised sounds for entrance, attacks and the picker.
 * @param {boolean} [options.attacks=true] Attack wherever the page is clicked.
 * @param {boolean} [options.follow=true]  Follow the mouse pointer.
 * @param {boolean|Element} [options.picker=true] Character picker: true floats it top-right,
 *        an element mounts it inside that element, false hides it.
 * @param {string}  [options.avoid]  Extra selector: clicks there never attack, and the
 *        companion steps away so it never covers them.
 * @param {string|false} [options.storageKey='anime-companion'] localStorage prefix; false disables saving.
 * @param {number}  [options.zIndex]
 */
export function mount(options = {}) {
  if (typeof window === 'undefined') return { destroy() {} };
  current?.destroy();

  const pack = options.characters?.characters ? options.characters : { characters: options.characters || {} };
  const roster = pack.characters;
  const characterIds = Object.keys(roster);
  if (!characterIds.length) throw new Error('anime-companion: pass a character pack, e.g. mount({ characters: bleach })');
  // Resolve once against the page, so '/sprites/' or 'sprites/' work as well as full URLs.
  let base = new URL(options.assetBase || pack.base || './', document.baseURI).href;
  if (!base.endsWith('/')) base += '/';
  const url = file => new URL(file, base).href;

  const prefix = options.storageKey === false ? null : (options.storageKey || 'anime-companion');
  const read = (key, fallback) => { if (!prefix) return fallback; try { return localStorage.getItem(`${prefix}:${key}`) ?? fallback; } catch { return fallback; } };
  const save = (key, value) => { if (!prefix) return; try { localStorage.setItem(`${prefix}:${key}`, value); } catch {} };

  const abort = new AbortController();
  const { signal } = abort;
  const on = (target, type, fn, opts = {}) => target.addEventListener(type, fn, { ...opts, signal });
  const observers = [];
  const timers = new Set();
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; };
  const cancelLater = id => { clearTimeout(id); timers.delete(id); };

  addStyles();
  const sound = createSound({ enabled: read('sound', options.sound === false ? 'off' : 'on') !== 'off', signal });

  // ---------- DOM ----------
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const host = document.createElement('div');
  host.className = 'ac-root ac-companion';
  host.innerHTML = '<button class="ac-hit" type="button" aria-label="Greet your companion"><span class="ac-sprite" aria-hidden="true"></span></button><span class="ac-reply" role="status"></span>';
  const hit = host.querySelector('.ac-hit'), reply = host.querySelector('.ac-reply'), sprite = host.querySelector('.ac-sprite');
  const field = document.createElement('div');
  field.className = 'ac-root ac-field';
  field.setAttribute('aria-hidden', 'true');
  if (options.zIndex != null) for (const el of [host, field]) el.style.setProperty('--ac-z', String(options.zIndex));
  document.body.append(field, host);

  // ---------- picker ----------
  let menu = null, drawer = null, card = null, rosterStrip = null, followButton = null, attackButton = null, soundButton = null;
  if (options.picker !== false) {
    menu = document.createElement('details');
    menu.className = 'ac-root ac-menu' + (options.picker instanceof Element ? ' is-inline' : '');
    if (options.zIndex != null) menu.style.setProperty('--ac-z', String(options.zIndex));
    menu.innerHTML = '<summary aria-label="Companion settings"><span class="ac-chip" aria-hidden="true"></span><span class="ac-chip-name"></span></summary>'
      + '<div class="ac-drawer"><div class="ac-card"><div class="ac-card-top"><span>Characters</span><span class="ac-count"></span></div>'
      + '<div class="ac-stage"><button type="button" class="ac-prev" aria-label="Previous character">‹</button><span class="ac-art" aria-hidden="true"></span><button type="button" class="ac-next" aria-label="Next character">›</button></div>'
      + '<h2 class="ac-name"></h2><span class="ac-technique" aria-live="polite"></span></div>'
      + '<div class="ac-roster" role="group" aria-label="Choose a character"></div>'
      + '<div class="ac-actions"><button type="button" data-toggle="follow"></button><button type="button" data-toggle="attacks"></button><button type="button" data-toggle="sound"></button></div>'
      + '<p class="ac-hint">Click the character to greet · Click the page to attack</p></div>';
    drawer = menu.querySelector('.ac-drawer');
    card = menu.querySelector('.ac-card');
    rosterStrip = menu.querySelector('.ac-roster');
    [followButton, attackButton, soundButton] = menu.querySelectorAll('.ac-actions button');
    for (const id of characterIds) {
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.character = id; b.title = roster[id].name; b.setAttribute('aria-label', roster[id].name);
      const art = document.createElement('span');
      art.style.backgroundImage = `url("${url(roster[id].atlas)}")`;
      art.setAttribute('aria-hidden', 'true');
      b.append(art);
      on(b, 'click', () => chooseCharacter(id));
      rosterStrip.append(b);
    }
    on(menu.querySelector('.ac-prev'), 'click', () => stepCharacter(-1));
    on(menu.querySelector('.ac-next'), 'click', () => stepCharacter(1));
    let swipeStart;
    on(card, 'pointerdown', e => { if (!e.target.closest('button')) swipeStart = e.clientX; });
    on(card, 'pointerup', e => { if (swipeStart !== undefined && Math.abs(e.clientX - swipeStart) > 45) stepCharacter(e.clientX < swipeStart ? 1 : -1); swipeStart = undefined; });
    on(card, 'pointercancel', () => { swipeStart = undefined; });
    on(menu, 'pointerenter', () => void warmCharacters(), { once: true });
    on(menu, 'toggle', () => { if (menu.open) { sound.play('shing', menu.getBoundingClientRect().left); void warmCharacters(); } });
    on(menu, 'pointerover', e => { const b = e.target.closest('button,summary'); if (b && e.pointerType !== 'touch' && !b.contains(e.relatedTarget)) sound.play('hover', e.clientX); });
    on(drawer, 'click', e => { if (e.target.closest('button')) sound.play('shing', e.clientX); });
    on(followButton, 'click', () => setFollow(!enabled));
    on(attackButton, 'click', () => setAttacks(!pageAttacks));
    on(soundButton, 'click', () => setSound(!sound.enabled));
    on(document, 'keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });
    on(document, 'pointerdown', e => { if (menu.open && !menu.contains(e.target) && !host.contains(e.target)) menu.open = false; });
    (options.picker instanceof Element ? options.picker : document.body).append(menu);
  }

  function paintCard(id) {
    if (!menu) return;
    const sheet = `url("${url(roster[id].atlas)}")`;
    const art = card.querySelector('.ac-art');
    art.style.scale = String(roster[id].heightCm ? roster[id].heightCm / 202 : 1);
    art.style.transformOrigin = '50% 100%';
    art.style.backgroundImage = sheet;
    menu.querySelector('.ac-chip').style.backgroundImage = sheet;
    menu.querySelector('.ac-chip-name').textContent = roster[id].name;
    menu.querySelector('summary').setAttribute('aria-label', `${roster[id].name}: companion settings`);
    card.querySelector('.ac-name').textContent = roster[id].name;
    card.querySelector('.ac-count').textContent = `${String(characterIds.indexOf(id) + 1).padStart(2, '0')} / ${characterIds.length}`;
    card.querySelector('.ac-technique').textContent = roster[id].technique || '';
    for (const b of rosterStrip.children) b.setAttribute('aria-pressed', String(b.dataset.character === id));
  }
  function paintToggles() {
    if (!menu) return;
    followButton.textContent = `Following · ${enabled ? 'on' : 'off'}`;
    followButton.setAttribute('aria-pressed', String(enabled));
    attackButton.textContent = `Attack · ${pageAttacks ? 'on' : 'off'}`;
    attackButton.setAttribute('aria-pressed', String(pageAttacks));
    soundButton.textContent = `Sound · ${sound.enabled ? 'on' : 'off'}`;
    soundButton.setAttribute('aria-pressed', String(sound.enabled));
  }
  function chooseCharacter(id) { paintCard(id); void loadCharacter(id); }
  function stepCharacter(offset) {
    const index = characterIds.indexOf(pendingCharacter);
    chooseCharacter(characterIds[(index + offset + characterIds.length) % characterIds.length]);
  }

  // ---------- assets ----------
  const characterAssets = new Map();
  function prepareCharacter(id) {
    if (characterAssets.has(id)) return characterAssets.get(id);
    const image = new Image(); image.src = url(roster[id].atlas);
    const run = new Image(); if (roster[id].run) run.src = url(roster[id].run);
    const assets = { image, run, ready: false };
    assets.promise = Promise.all([image.decode(), roster[id].run ? run.decode() : Promise.resolve()])
      .then(() => { assets.ready = true; return assets; })
      .catch(error => { characterAssets.delete(id); throw error; });
    characterAssets.set(id, assets);
    return assets;
  }
  let warming = false;
  async function warmCharacters() {
    if (warming) return; warming = true;
    const ids = [...characterIds];
    const worker = async () => { while (ids.length && !signal.aborted) { const id = ids.shift(); try { await prepareCharacter(id).promise; } catch {} } };
    await Promise.all([worker(), worker()]);
  }
  const effectLoads = new Map(), effectImages = new Map();
  function preloadEffect(id) {
    if (!roster[id].effect) return Promise.resolve();
    if (!effectLoads.has(id)) {
      const load = async () => {
        for (let attempt = 0; attempt < 3; attempt++) {
          const image = new Image();
          image.src = url(roster[id].effect) + (attempt ? `?retry=${attempt}` : '');
          try { await image.decode(); effectImages.set(id, image); return; } catch (error) { if (attempt === 2) throw error; }
        }
      };
      effectLoads.set(id, load().catch(error => { effectLoads.delete(id); throw error; }));
    }
    return effectLoads.get(id);
  }

  // ---------- state ----------
  const saved = read('character', null);
  // The visitor's own pick wins; options.character is only the first-visit default.
  let character = Object.hasOwn(roster, saved || '') ? saved : Object.hasOwn(roster, options.character || '') ? options.character : characterIds[0];
  let pendingCharacter = character, characterRequest = 0, ready = false;
  let enabled = read('follow', options.follow === false ? 'off' : 'on') !== 'off';
  let pageAttacks = read('attacks', options.attacks === false ? 'off' : 'on') !== 'off';
  const earlyAttacks = [];
  let frame = 0, idleTimer = 0, reactionTimer = 0;
  let speed = 0, stride = 0, currentCell = -1, parkTimer = 0, greetingTimer = 0;
  let parking = false, greeting = false, hovering = false;
  let atlasURL = '', runURL = '';
  let x = 70, y = 140, tx = 70, ty = 140, seen = false, lastTime = 0;
  let state = 'rest', facing = 1;
  const slashes = new Set();
  const supported = () => !calm.matches;
  let overlay = null;
  const active = () => !overlay && ready && enabled && supported() && !document.hidden;

  // ---------- entrance and idle detail ----------
  function finishEntrance() {
    host.querySelector('.ac-entrance')?.remove();
    host.classList.remove('is-entering');
  }
  function characterEntrance(id) {
    host.querySelector('.ac-entrance')?.remove();
    const gate = document.createElement('span');
    gate.className = 'ac-entrance ' + (['gate', 'rift', 'star'].includes(roster[id].entrance) ? roster[id].entrance : 'gate');
    gate.setAttribute('aria-hidden', 'true');
    gate.innerHTML = '<i class="ac-gate-light"></i><i class="ac-gate-lintel"></i><i class="ac-gate-threshold"></i><i class="ac-gate-door ac-gate-left"></i><i class="ac-gate-door ac-gate-right"></i>';
    host.append(gate); host.classList.add('is-entering');
    sound.play('arrive');
    return new Promise(resolve => later(() => {
      const isCurrent = host.querySelector('.ac-entrance') === gate;
      gate.remove();
      if (isCurrent) host.classList.remove('is-entering');
      resolve();
    }, ENTRANCE_MS));
  }
  function idleDetail(id) {
    host.querySelector('.ac-idle')?.remove();
    const detail = document.createElement('span');
    detail.className = 'ac-idle'; detail.setAttribute('aria-hidden', 'true');
    detail.textContent = roster[id].idle || '…';
    host.append(detail);
    later(() => detail.remove(), 2400);
  }

  // ---------- loading a character ----------
  async function loadCharacter(id, { entrance = true } = {}) {
    if (!Object.hasOwn(roster, id)) return;
    pendingCharacter = id;
    const request = ++characterRequest;
    const assets = prepareCharacter(id);
    const effectReady = preloadEffect(id);
    try { await Promise.all([assets.ready ? Promise.resolve() : assets.promise, effectReady]); }
    catch { if (request === characterRequest) { pendingCharacter = character; paintCard(character); } return; }
    if (request !== characterRequest || signal.aborted) return;
    clear(); finishEntrance();
    character = id; atlasURL = assets.image.src; runURL = roster[id].run ? assets.run.src : assets.image.src;
    const heightCm = roster[id].heightCm || 181;
    const bodyHeight = 40 * heightCm / 181;
    const cellSize = bodyHeight / (roster[id].standingHeightFraction || 0.95);
    sprite.style.width = cellSize + 'px'; sprite.style.height = cellSize + 'px';
    sprite.style.left = (32 - cellSize / 2) + 'px'; sprite.style.top = (56 - cellSize * (roster[id].standingBottomFraction || 0.97)) + 'px';
    host.style.setProperty('--portal-scale', String(.64 * heightCm / 181));
    currentCell = -1; cell(0); ready = true;
    save('character', id);
    label();
    if (overlay) { dockCompanion(); if (entrance && seen) void characterEntrance(id); }
    else if (active()) {
      seen = true; draw(); host.classList.add('is-visible');
      if (entrance) void characterEntrance(id);
      if (request === characterRequest && active()) { park(); for (const target of earlyAttacks.splice(0)) requestAttack(target.x, target.y); }
    }
  }

  // ---------- docking beside open dialogs and the picker ----------
  function openPanel() {
    const dialogs = [...document.querySelectorAll('dialog[open]')];
    return dialogs.at(-1) || (menu?.open ? drawer : null);
  }
  function dockCompanion() {
    if (!overlay) return;
    finishEntrance(); clear();
    if (!ready || !enabled || !supported() || document.hidden) return;
    const parent = overlay.tagName === 'DIALOG' ? overlay : document.body;
    const canPopover = typeof host.showPopover === 'function';
    if (host.parentElement !== parent) { if (canPopover && host.matches(':popover-open')) host.hidePopover(); parent.append(host); }
    if (canPopover) { host.setAttribute('popover', 'manual'); host.classList.add('is-docked'); if (!host.matches(':popover-open')) host.showPopover(); }
    const rect = overlay.getBoundingClientRect();
    const margin = 34;
    const clampX = v => Math.max(margin, Math.min(innerWidth - margin, v));
    const clampY = v => Math.max(margin, Math.min(innerHeight - margin, v));
    const overlaps = x + margin > rect.left && x - margin < rect.right && y + margin > rect.top && y - margin < rect.bottom;
    let destination = { x, y };
    if (overlaps) {
      const candidates = [{ x: rect.left - margin, y: clampY(y) }, { x: rect.right + margin, y: clampY(y) }, { x: clampX(x), y: rect.top - margin }, { x: clampX(x), y: rect.bottom + margin }]
        .filter(p => p.x >= margin && p.x <= innerWidth - margin && p.y >= margin && p.y <= innerHeight - margin);
      candidates.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
      // Full-screen dialogs have no outside space: stay visible in the top layer.
      destination = candidates[0] || { x: clampX(x), y: clampY(rect.top + 24) };
    }
    overlay.classList.remove('has-docked-preview');
    tx = destination.x; ty = destination.y; seen = true; draw(); host.classList.add('is-visible');
    if (Math.hypot(tx - x, ty - y) < 1) { pose('rest'); return; }
    const owner = overlay; let previous = 0, walkTime = 0;
    pose('run');
    const escapeStep = now => {
      frame = 0; if (overlay !== owner || !enabled || document.hidden || signal.aborted) return;
      const dt = previous ? Math.min((now - previous) / 1000, .04) : 1 / 60; previous = now;
      const dx = tx - x, dy = ty - y, distance = Math.hypot(dx, dy), step = Math.min(distance, 190 * dt);
      if (distance <= 1) { x = tx; y = ty; draw(); pose('rest'); return; }
      if (Math.abs(dx) > 1) facing = dx < 0 ? -1 : 1;
      walkTime += dt; cell(runFrame(walkTime), true);
      x += dx / distance * step; y += dy / distance * step; draw(); frame = requestAnimationFrame(escapeStep);
    };
    frame = requestAnimationFrame(escapeStep);
  }
  function syncPanel() {
    const next = openPanel();
    if (next === overlay) return;
    overlay?.classList.remove('has-docked-preview');
    overlay = next;
    if (overlay) { dockCompanion(); return; }
    finishEntrance();
    if (host.hasAttribute('popover') && host.matches(':popover-open')) host.hidePopover();
    host.removeAttribute('popover'); host.classList.remove('is-docked'); document.body.append(host);
    returnToCorner();
  }
  const panelWatch = new MutationObserver(syncPanel);
  panelWatch.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
  observers.push(panelWatch);
  on(window, 'resize', () => { if (overlay) dockCompanion(); }, { passive: true });

  // ---------- attacks ----------
  const attackQueue = createAttackQueue({
    available: () => active() && seen && !greeting,
    start: ({ x: targetX }) => { cancelAnimationFrame(frame); frame = 0; cancelLater(idleTimer); cancelLater(reactionTimer); reactionTimer = 0; speed = 0; parking = false; facing = targetX < x ? -1 : 1; draw(); pose('attack'); },
    release: target => { attackCell(1); fire(target.x, target.y); },
    recover: () => attackCell(2),
    finish: () => { if (active() && seen) { rest(); armPark(); wake(); } },
    setTimer: later, clearTimer: cancelLater,
  });
  function fire(targetX, targetY) {
    if (launchEffect({ x: x + facing * 18, y, targetX, targetY })) sound.play('slash', character);
  }
  // Effect sheet: 2x2 cells played in reading order. attack.mode: none = flies toward
  // the click; 'local' = plays in place; 'target' = appears at the click.
  function launchEffect({ x: fromX, y: fromY, targetX, targetY }) {
    const spec = roster[character].attack;
    // Never claim an invisible, undecoded image as a successful effect.
    if (!spec || !effectImages.has(character)) return false;
    const { size: baseSize = 150, duration = 460, reach = 100, mode, inPlace = false } = spec;
    const dx = targetX - fromX, dy = targetY - fromY, distance = Math.hypot(dx, dy), ux = distance ? dx / distance : 1, uy = distance ? dy / distance : 0;
    const width = field.clientWidth || innerWidth, height = field.clientHeight || innerHeight;
    const size = Math.min(Math.round(baseSize * .6), width - 8, height - 8);
    const clamp = (v, max) => Math.max(size / 2, Math.min(max - size / 2, v));
    const cx = clamp(mode === 'target' ? targetX : fromX + ux * (inPlace ? 0 : 35), width), cy = clamp(mode === 'target' ? targetY : fromY, height);
    const travel = Math.min(reach, distance), ex = clamp(cx + ux * travel, width) - cx, ey = clamp(cy + uy * travel, height) - cy, angle = mode ? 0 : Math.atan2(dy, dx);
    const node = document.createElement('div');
    node.className = 'ac-effect'; node.dataset.effect = character;
    Object.assign(node.style, { width: size + 'px', height: size + 'px', left: cx - size / 2 + 'px', top: cy - size / 2 + 'px', transformOrigin: '50% 50%', backgroundImage: `url("${effectImages.get(character).src}")`, backgroundSize: '200% 200%', backgroundRepeat: 'no-repeat' });
    field.append(node);
    // Step each cell interval, not the entire effect timeline (which freezes frame zero).
    const frames = node.animate(['0% 0%', '100% 0%', '0% 100%', '100% 100%', '100% 100%'].map((backgroundPosition, i) => ({ backgroundPosition, offset: i / 4, easing: 'steps(1,end)' })), { duration, easing: 'linear', fill: 'forwards' });
    const motion = node.animate([{ transform: `translate(0px,0px) rotate(${angle}rad)`, opacity: 1 }, { transform: `translate(${ex}px,${ey}px) rotate(${angle}rad)`, opacity: 1, offset: .78 }, { transform: `translate(${ex}px,${ey}px) rotate(${angle}rad)`, opacity: 0 }], { duration, easing: 'linear', fill: 'forwards' });
    const item = { node, animation: { cancel() { frames.cancel(); motion.cancel(); } } };
    slashes.add(item);
    const cleanup = () => { node.remove(); slashes.delete(item); };
    motion.finished.then(cleanup, cleanup);
    while (slashes.size > 6) { const oldest = slashes.values().next().value; oldest.animation.cancel(); oldest.node.remove(); slashes.delete(oldest); }
    return true;
  }

  // ---------- sprite frames ----------
  // Atlas: 3x3 cells: rest, run 1, run 2, sit, wave, sleep, attack windup, swing, recovery.
  // Optional run sheet: 2x2 cells of a four-frame run cycle, all facing right.
  const runFrame = t => roster[character].drift ? 0 : roster[character].run ? Math.floor(t / .125) % 4 : 1 + Math.floor(t / .125) % 2;
  function cell(index, running = false) {
    const key = `${running}:${index}`;
    if (currentCell === key) return;
    currentCell = key;
    const separate = running && roster[character].run;
    const columns = separate ? 2 : 3;
    sprite.style.backgroundImage = `url("${separate ? runURL : atlasURL}")`;
    sprite.style.backgroundSize = `${columns * 100}% ${columns * 100}%`;
    sprite.style.backgroundPosition = `${index % columns * 100 / (columns - 1)}% ${Math.floor(index / columns) * 100 / (columns - 1)}%`;
    sprite.style.setProperty('--frame-flip', 1);
  }
  function attackCell(index) { cell(6 + Math.min(index, 2)); }
  function pose(next) {
    state = next; host.dataset.state = next;
    if (next === 'run') { stride = 0; cell(roster[character].run ? 0 : 1, true); return; }
    if (next === 'attack') { attackCell(0); return; }
    cell(({ rest: 0, run: 1, sit: 3, wave: 4, sleep: 5, attack: 6 })[next]);
    if (next === 'sleep') idleDetail(character);
  }
  function label() {
    paintCard(character); paintToggles();
    hit.setAttribute('aria-label', `Greet ${roster[character].name}`);
  }

  // ---------- staying clear of controls ----------
  let protectedControl = null;
  if (!finePointer.matches) hit.style.setProperty('pointer-events', 'none', 'important');
  const clickable = 'a,button,input,textarea,select,summary,label,[role="button"],[role="tab"],[contenteditable="true"]' + (options.avoid ? ',' + options.avoid : '');
  function outsideControl(px, py) {
    if (!protectedControl?.isConnected) return { x: px, y: py };
    const r = protectedControl.getBoundingClientRect(), gap = 58;
    const left = r.left - gap, right = r.right + gap, top = r.top - gap, bottom = r.bottom + gap;
    if (px < left || px > right || py < top || py > bottom) return { x: px, y: py };
    const choices = [{ x: left, y: py }, { x: right, y: py }, { x: px, y: top }, { x: px, y: bottom }].filter(p => p.x >= 26 && p.x <= innerWidth - 26 && p.y >= 26 && p.y <= innerHeight - 26);
    choices.sort((a, b) => Math.hypot(a.x - px, a.y - py) - Math.hypot(b.x - px, b.y - py));
    return choices[0] || { x: 26, y: 26 };
  }
  on(document, 'pointermove', event => {
    protectedControl = document.elementsFromPoint(event.clientX, event.clientY).filter(e => !host.contains(e)).map(e => e.closest(clickable)).find(Boolean) || null;
    // Even while walking away, the companion cannot intercept a control's click.
    hit.style.setProperty('pointer-events', protectedControl || !finePointer.matches ? 'none' : 'auto', 'important');
    if (protectedControl) { hovering = false; const point = outsideControl(x, y); if (point.x !== x || point.y !== y) { x = point.x; y = point.y; draw(); } }
  }, { capture: true, passive: true });

  // ---------- movement ----------
  function draw() {
    const safe = outsideControl(x, y); x = safe.x; y = safe.y;
    x = Math.max(26, Math.min(innerWidth - 26, x));
    y = Math.max(26, Math.min(innerHeight - 26, y));
    host.style.transform = `translate3d(${x}px,${y}px,0)`;
    host.style.setProperty('--facing', facing);
  }
  function rest() {
    speed = 0; cancelLater(idleTimer);
    if (parking && Math.hypot(tx - x, ty - y) <= .5) {
      pose('sit');
      idleTimer = later(() => { if (active() && parking && !greeting) pose('sleep'); }, 4500);
    } else pose('rest');
  }
  function corner() { return { x: x < innerWidth / 2 ? 34 : innerWidth - 34, y: innerHeight - 36 }; }
  function park() {
    cancelLater(parkTimer); parkTimer = 0; cancelLater(reactionTimer); reactionTimer = 0;
    if (!active() || !seen || greeting || state === 'attack') { if (active() && seen) parkTimer = later(park, 800); return; }
    parking = true; const home = corner(); tx = home.x; ty = home.y; wake();
  }
  function armPark() { cancelLater(parkTimer); parkTimer = later(park, 5000); }
  function hello() {
    if (!active()) return;
    attackQueue.cancel();
    cancelAnimationFrame(frame); frame = 0; cancelLater(idleTimer); cancelLater(reactionTimer); reactionTimer = 0; cancelLater(parkTimer); cancelLater(greetingTimer);
    for (const item of slashes) { item.animation.cancel(); item.node.remove(); } slashes.clear();
    speed = 0; greeting = true; pose('wave');
    reply.textContent = roster[character].greeting || 'Hi!';
    greetingTimer = later(() => { greeting = false; reply.textContent = ''; park(); }, 1600);
  }
  // Stop to greet the pointer so the small character remains easy to click.
  on(hit, 'pointerenter', () => { if (overlay) return; hovering = true; cancelAnimationFrame(frame); frame = 0; if (state === 'run') rest(); });
  on(hit, 'pointerleave', () => { hovering = false; if (!greeting) wake(); });
  on(hit, 'pointerdown', event => {
    if (event.button !== 0) return;
    event.stopPropagation();
    // Lock position for the entire press so a moving sprite cannot escape its click.
    hovering = true; cancelAnimationFrame(frame); frame = 0;
    hello();
  });
  on(hit, 'click', event => { event.stopPropagation(); if (event.detail === 0) hello(); });
  function wake() {
    if (!host.classList.contains('is-entering') && !frame && state !== 'attack' && !greeting && !hovering && active() && seen) { lastTime = 0; frame = requestAnimationFrame(tick); }
  }
  function tick(now) {
    frame = 0;
    if (!active() || !seen || state === 'attack' || greeting || hovering) return;
    const dt = lastTime ? Math.min((now - lastTime) / 1000, .04) : 1 / 60; lastTime = now;
    const dx = tx - x, dy = ty - y, distance = Math.hypot(dx, dy);
    const stop = parking ? 0 : 80;
    if (distance <= stop + .5) { rest(); return; }
    cancelLater(idleTimer); if (state !== 'run') pose('run');
    if (Math.abs(dx) > 18) facing = dx < 0 ? -1 : 1;
    const desired = Math.min(190, Math.sqrt(2 * 420 * Math.max(0, distance - stop)));
    speed += Math.max(-650 * dt, Math.min(420 * dt, desired - speed));
    const step = Math.min(distance - stop, speed * dt);
    stride += dt;
    // Stable 8 fps cadence; the body never flickers faster as chase speed rises.
    cell(runFrame(stride), true);
    x += dx / distance * step; y += dy / distance * step; draw();
    frame = requestAnimationFrame(tick);
  }
  function clear() {
    attackQueue.cancel();
    cancelAnimationFrame(frame); frame = 0; cancelLater(idleTimer); cancelLater(reactionTimer); reactionTimer = 0; speed = 0; cancelLater(parkTimer); cancelLater(greetingTimer); greeting = false; hovering = false; parking = false; reply.textContent = '';
    seen = false; host.classList.remove('is-visible'); pose('rest');
    for (const item of slashes) { item.animation.cancel(); item.node.remove(); }
    slashes.clear();
  }
  on(document, 'pointermove', event => {
    if (!active() || event.pointerType !== 'mouse') return;
    armPark();
    if (greeting || event.target.closest?.('.ac-hit')) return;
    parking = false;
    tx = Math.max(32, Math.min(innerWidth - 32, event.clientX)); ty = Math.max(42, Math.min(innerHeight - 42, event.clientY));
    const safe = outsideControl(tx, ty); tx = safe.x; ty = safe.y;
    if (!seen) { seen = true; draw(); host.classList.add('is-visible'); rest(); }
    if (Math.hypot(tx - x, ty - y) > 90 && !frame && !reactionTimer && state !== 'attack') {
      reactionTimer = later(() => { reactionTimer = 0; wake(); }, state === 'sleep' ? 420 : 160);
    }
  }, { passive: true });

  // Fire on press: dragging or chasing a moving target can suppress a browser click.
  const noAttack = 'input,textarea,select,[contenteditable="true"],.ac-menu,.ac-hit' + (options.avoid ? ',' + options.avoid : '');
  function pageAttack(event) {
    if (!pageAttacks || event.button !== 0 || !(event.target instanceof Element) || event.target.closest(noAttack)) return;
    // Close and undock synchronously before this same press starts a swing.
    if (menu?.open) { menu.open = false; syncPanel(); }
    requestAttack(event.clientX, event.clientY);
  }
  on(document, 'pointerdown', pageAttack, { passive: true, capture: true });
  // Keyboard/assistive activation has no pointerdown. Ignore mouse clicks to avoid duplicates.
  on(document, 'click', event => { if (event.detail === 0) pageAttack(event); }, { passive: true, capture: true });
  function requestAttack(targetX, targetY) {
    if (!ready && enabled && supported() && !document.hidden && !overlay) { if (earlyAttacks.length < 3) earlyAttacks.push({ x: targetX, y: targetY }); else earlyAttacks[2] = { x: targetX, y: targetY }; return; }
    if (!active()) return;
    if (!seen) { seen = true; draw(); host.classList.add('is-visible'); }
    cancelLater(greetingTimer); greeting = false; reply.textContent = '';
    // A swing takes over from arrival; never replay the gate during an attack.
    finishEntrance();
    armPark(); attackQueue.push({ x: targetX, y: targetY });
  }

  // ---------- toggles ----------
  function setFollow(value) {
    enabled = !!value; clear(); label(); save('follow', enabled ? 'on' : 'off');
    if (overlay) dockCompanion();
    else if (active()) { seen = true; host.classList.add('is-visible'); characterEntrance(character).then(() => { if (active()) park(); }); }
  }
  function setAttacks(value) { pageAttacks = !!value; save('attacks', pageAttacks ? 'on' : 'off'); paintToggles(); }
  function setSound(value) { sound.setEnabled(value); save('sound', sound.enabled ? 'on' : 'off'); paintToggles(); }

  // Return through the movement loop. Hidden tabs pause at their current position
  // and resume on visibility; lifecycle events never teleport the companion.
  function returnToCorner() {
    if (overlay) { dockCompanion(); return; }
    if (!ready || !enabled || !supported()) return;
    clear();
    seen = true; parking = true;
    const home = corner(); tx = home.x; ty = home.y;
    draw(); host.classList.add('is-visible'); wake();
  }
  // Only a real mouse leaving the window counts. Touch fires pointerleave on every
  // finger lift, which used to cancel each tap's attack (a bug in the original too).
  on(document.documentElement, 'pointerleave', event => { if (event.pointerType === 'mouse') returnToCorner(); });
  on(window, 'blur', returnToCorner);
  on(window, 'resize', () => { draw(); if (parking) returnToCorner(); }, { passive: true });
  on(window, 'pagehide', returnToCorner);
  on(window, 'pageshow', returnToCorner);
  on(document, 'visibilitychange', returnToCorner);
  for (const query of [finePointer, calm]) on(query, 'change', () => { label(); if (supported() && enabled) returnToCorner(); else clear(); });

  label();
  void loadCharacter(character, { entrance: true });

  const api = {
    /** The current character id. */
    get character() { return character; },
    /** All character ids in the pack. */
    characters: characterIds,
    /** Switch character (plays its entrance). */
    setCharacter(id) { chooseCharacter(id); },
    /** Swing at a point on screen, as if the page were clicked there. */
    attack(targetX, targetY) { requestAttack(targetX, targetY); },
    /** Wave and say the greeting. */
    greet() { hello(); },
    setFollow, setAttacks, setSound,
    /** Remove the companion, its picker, styles, listeners, timers and audio. */
    destroy() {
      if (signal.aborted) return;
      clear(); abort.abort();
      for (const o of observers) o.disconnect();
      for (const id of timers) clearTimeout(id); timers.clear();
      cancelAnimationFrame(frame);
      if (host.hasAttribute('popover') && host.matches(':popover-open')) host.hidePopover();
      host.remove(); field.remove(); menu?.remove();
      sound.destroy(); removeStyles();
      if (current === api) current = null;
    },
  };
  current = api;
  return api;
}

export default mount;
