// Drop-in: <script type="module" src=".../anime-companion/auto.js"></script>
// Mounts the companion with the Bleach pack and every feature on.
// Add data-character="rukia", data-sound="off", data-attacks="off" or data-picker="off"
// to the script tag to change the defaults.
import { mount } from './src/index.js';
import bleach from './packs/bleach/index.js';

// Find our own tag, even when a CDN redirected the URL (e.g. to a pinned version).
const tags = [...document.querySelectorAll('script[src]')].filter(s => /auto\.js(\?|#|$)/.test(s.src));
const tag = tags.find(s => s.src === import.meta.url) || tags.find(s => s.src.includes('anime-companion')) || (tags.length === 1 ? tags[0] : null);
const flag = name => tag?.dataset[name];
const start = () => {
  window.animeCompanion = mount({
    characters: bleach,
    character: flag('character'),
    sound: flag('sound') !== 'off',
    attacks: flag('attacks') !== 'off',
    picker: flag('picker') !== 'off',
  });
};
if (document.body) start(); else addEventListener('DOMContentLoaded', start, { once: true });
