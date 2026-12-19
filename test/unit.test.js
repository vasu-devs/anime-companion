import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createAttackQueue } from '../src/attack-queue.js';
import bleach from '../packs/bleach/index.js';

function fakeClock() {
  let now = 0, nextId = 0; const timers = new Map();
  return {
    timers,
    setTimer: (fn, ms) => { const id = ++nextId; timers.set(id, { fn, at: now + ms }); return id; },
    clearTimer: id => timers.delete(id),
    advance(ms) {
      const end = now + ms;
      for (;;) {
        const first = [...timers].sort((a, b) => a[1].at - b[1].at)[0];
        if (!first || first[1].at > end) break;
        timers.delete(first[0]); now = first[1].at; first[1].fn();
      }
      now = end;
    },
  };
}

test('attack queue finishes each swing, then plays buffered clicks in order', () => {
  const clock = fakeClock(); const released = [];
  const q = createAttackQueue({ available: () => true, start() {}, release: t => released.push(t), recover() {}, finish() {}, ...clock });
  q.push('a'); clock.advance(20); q.push('b'); clock.advance(20); q.push('c'); clock.advance(1000);
  assert.deepEqual(released, ['a', 'b', 'c']);
  assert.equal(clock.timers.size, 0);
});

test('attack queue keeps at most three pending clicks, replacing the last', () => {
  const clock = fakeClock(); const released = [];
  const q = createAttackQueue({ available: () => true, start() {}, release: t => released.push(t), recover() {}, finish() {}, ...clock });
  q.push('first'); for (let i = 0; i < 100; i++) q.push(i); clock.advance(2000);
  assert.deepEqual(released, ['first', 0, 1, 99]);
});

test('cancel drops the swing and everything queued', () => {
  const clock = fakeClock(); const released = [];
  const q = createAttackQueue({ available: () => true, start() {}, release: t => released.push(t), recover() {}, finish() {}, ...clock });
  q.push('x'); q.push('y'); q.cancel(); clock.advance(1000);
  assert.equal(released.length, 0);
  q.push('after'); clock.advance(400);
  assert.deepEqual(released, ['after']);
});

test('the Bleach pack is complete: 16 characters, every sprite on disk', () => {
  const ids = Object.keys(bleach.characters);
  assert.equal(ids.length, 16);
  const dir = fileURLToPath(bleach.base);
  for (const [id, c] of Object.entries(bleach.characters)) {
    for (const key of ['name', 'greeting', 'atlas', 'effect', 'attack', 'entrance']) assert.ok(c[key], `${id} has ${key}`);
    assert.ok(['gate', 'rift', 'star'].includes(c.entrance), `${id} entrance`);
    for (const file of [c.atlas, c.run, c.effect].filter(Boolean)) assert.ok(existsSync(dir + file), `${id}: ${file} exists`);
  }
});

// Set PORTFOLIO_TEST_DIR to the portfolio's public/test folder to compare against the original.
const original = process.env.PORTFOLIO_TEST_DIR;
test('the pack matches the portfolio roster it was generated from', { skip: !original || !existsSync(`${original}/bleach-roster.js`) }, async () => {
  const { roster } = await import(`${original}/bleach-roster.js`);
  const { effectSpecs } = await import(`${original}/bleach-effects.js`);
  for (const [id, r] of Object.entries(roster)) {
    const c = bleach.characters[id];
    assert.equal(c.name, r.name); assert.equal(c.greeting, r.greeting); assert.equal(c.heightCm, r.heightCm);
    assert.equal(c.standingHeightFraction, r.standingHeightFraction); assert.equal(!!c.run, !!r.run); assert.equal(!!c.drift, !!r.drift);
    const [size, duration, reach, mode] = effectSpecs[id];
    assert.deepEqual([c.attack.size, c.attack.duration, c.attack.reach, c.attack.mode], [size, duration, reach, mode]);
  }
});

test('styles define every class the script creates', () => {
  const css = readFileSync(new URL('../src/styles.js', import.meta.url), 'utf8');
  const js = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  const made = new Set([...js.matchAll(/(?<![-\w])ac-[a-z-]+/g)].map(m => m[0]));
  const styled = new Set([...css.matchAll(/\.(ac-[a-z-]+)/g)].map(m => m[1]));
  const unstyledOnPurpose = new Set(['ac-count', 'ac-prev', 'ac-next', 'ac-gate-left', 'ac-gate-right']);
  for (const name of made) if (!unstyledOnPurpose.has(name)) assert.ok(styled.has(name), `.${name} has CSS`);
});
