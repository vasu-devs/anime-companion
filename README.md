# anime-companion

A tiny anime character for your website. It walks in through a gate, follows your cursor, stops to greet you when clicked, parks in a corner, falls asleep, and strikes wherever you click, with its own attack effect and sound.

One line. No framework, no build step, no audio files.

![The companion entering through its gate, chasing the cursor, attacking, greeting, and three other characters arriving and attacking](https://raw.githubusercontent.com/vasu-devs/anime-companion/main/docs/demo.gif)

**[Try the live demo →](https://vasu-devs.github.io/anime-companion/demo/)**

> Status: built and tested locally, not yet published to npm. Until it is, the CDN line below loads nothing; serve this folder yourself and point `src` at its `auto.js`.

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/anime-companion/auto.js"></script>
```

That tag mounts everything: 16 characters, the entrance gates, movement, attacks, the character picker and the sounds.

## What it does

| | |
|---|---|
| **Entrance** | Each character arrives through its own gate: a paper-screen door, a torn black rift, or a star of light. |
| **Movement** | Chases the mouse with acceleration and braking, stops about 80 px short, faces where it is going, runs at a steady 8 fps. |
| **Idle** | After 5 s without movement it walks to the nearest bottom corner, sits, then falls asleep. |
| **Greeting** | Click the character: it waves and says its line. |
| **Attacks** | Click anywhere else: it swings toward the click and fires its own effect. Rapid clicks queue (up to three), never restart a swing. |
| **Sound** | Synthesised live with Web Audio: a flash-step on entrance, a blade swish and clash per character on attack, soft clicks in the picker. |
| **Manners** | Never covers a button or link under the pointer, steps aside from open `<dialog>`s, pauses in hidden tabs, hides itself under `prefers-reduced-motion`. |
| **Picker** | A chip in the top-right opens a character card with all 16, plus Follow, Attack and Sound switches. Choices are remembered. |

## Options for the script tag

```html
<script type="module" src=".../auto.js"
  data-character="rukia" data-sound="off" data-attacks="off" data-picker="off"></script>
```

The mounted companion is on `window.animeCompanion`.

## Use it from npm

```sh
npm i anime-companion
```

```js
import { mount } from 'anime-companion';
import bleach from 'anime-companion/packs/bleach';

const companion = mount({ characters: bleach });
// later
companion.destroy();
```

With Vite (checked with a production build) and other bundlers, copy `node_modules/anime-companion/packs/bleach/sprites/` into your public folder and say where it lives:

```js
mount({ characters: bleach, assetBase: '/companion-sprites/' });
```

In React, mount it in an effect:

```jsx
useEffect(() => mount({ characters: bleach }).destroy, []);
```

### `mount(options)`

| Option | Default | |
|---|---|---|
| `characters` | required | A character pack, e.g. `bleach`. |
| `assetBase` | the pack's folder | URL of the folder holding the sprite files. |
| `character` | the first | First-visit character. A visitor's own pick is remembered and wins. |
| `sound` | `true` | Sound effects. |
| `attacks` | `true` | Attack on page clicks. |
| `follow` | `true` | Follow the mouse. |
| `picker` | `true` | `true` floats the picker top-right, an element mounts it inside that element, `false` hides it. |
| `avoid` | | A CSS selector the companion never covers and never attacks on (it already avoids links, buttons and form fields). |
| `storageKey` | `'anime-companion'` | localStorage prefix. `false` saves nothing. |
| `zIndex` | `2147483000` | Stacking level. |

### What `mount` returns

| | |
|---|---|
| `character` | The current character id. |
| `characters` | All ids in the pack. |
| `setCharacter(id)` | Switch, with its entrance. |
| `attack(x, y)` | Swing at a point, as if the page were clicked there. |
| `greet()` | Wave and say hello. |
| `setFollow(bool)`, `setAttacks(bool)`, `setSound(bool)` | The picker's switches. |
| `destroy()` | Removes the companion, picker, styles, listeners, timers and audio. |

Only one companion runs at a time; mounting again replaces the previous one.

### Colours

The picker and speech bubble read CSS variables, light and dark by default:

```css
.ac-root { --ac-accent: #e4572e; --ac-card: #fff; --ac-ink: #111; }
```

Available: `--ac-ink`, `--ac-muted`, `--ac-line`, `--ac-page`, `--ac-card`, `--ac-accent`, `--ac-wash`, `--ac-z`.

## Bring your own character

A pack is a folder of images plus a list:

```js
export default {
  base: new URL('./sprites/', import.meta.url).href,
  characters: {
    hero: {
      name: 'Hero',
      greeting: 'Hi!',
      technique: 'Sword · wave slash',   // shown in the picker
      atlas: 'hero.webp',                // required, 3x3 sheet
      run: 'hero-run.webp',              // optional, 2x2 run cycle
      effect: 'effects/hero.webp',       // optional, 2x2 attack effect
      attack: { size: 160, duration: 460, reach: 100 },
      entrance: 'gate',                  // 'gate' | 'rift' | 'star'
      idle: '…',                         // shown above it when it falls asleep
      heightCm: 175,                     // relative size between characters (181 = 40 px tall)
    },
  },
};
```

**Atlas (3x3, square cells, transparent background), in reading order:** stand, run 1, run 2, sit, wave, sleep, attack windup, attack swing, attack recovery. All facing right, feet on the same baseline. The Bleach sheets are 768x768.

**Run sheet (2x2, optional):** a four-frame run cycle facing right. Without one, run 1 and run 2 from the atlas alternate.

**Effect (2x2):** four frames played in reading order. `attack.mode` picks where it plays: unset flies toward the click, `'local'` plays at the character, `'target'` appears at the click. `reach` is how far it travels in px, `duration` is in ms, and `inPlace: true` keeps it on the character instead of 35 px ahead.

Optional fine-tuning: `standingHeightFraction` and `standingBottomFraction` say how much of a cell the standing figure fills and where its feet sit, so characters of different heights line up. `drift: true` holds the stand frame while moving, for characters that float.

## Notes

- **The first entrance is silent.** Browsers block audio until the visitor clicks, taps or presses a key, so sound starts with the first interaction.
- **Touch screens:** the character appears and attacks on tap. Following needs a mouse.
- **Reduced motion:** with `prefers-reduced-motion: reduce` the companion stays hidden.

## About the Bleach pack

The 16 included characters are generated fan-art interpretations of characters from *Bleach* (Tite Kubo, Shueisha, Studio Pierrot). They are not official assets, and the characters, names and technique names belong to their owners. The **code** is MIT-licensed. The **Bleach pack** is a fan tribute for personal, non-commercial sites only. For anything else, make your own pack: the engine knows nothing about Bleach.

## Development

```sh
npm test                       # unit tests: attack queue, pack completeness, styles
npm run e2e                    # real Chromium: entrance, chase, greet, attack, park, sleep,
                               # all 16 characters, reload, dialog, picker, destroy, auto.js,
                               # a page with hostile global CSS, phone tap, reduced motion
E2E_BROWSER=firefox npm run e2e   # the same checks in Firefox
npm run demo                   # then open http://localhost:4177/demo/
node test/record-demo.mjs out  # re-record the README clip (crop 480x270+40+100, 1.5x)
```

Screenshots from the e2e run land in `test/out/`. To compare the entrances with the portfolio original, set `PORTFOLIO_PUBLIC_DIR` (e2e) and `PORTFOLIO_TEST_DIR` (unit) to the portfolio's `public` and `public/test` folders.

Made by Vasudev Siddh. Extracted from the companion on his portfolio.
