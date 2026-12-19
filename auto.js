// Drop-in: <script type="module" src=".../anime-companion/auto.js"></script>
// Mounts the companion with the Bleach pack and every feature on.
// Add data-character="rukia", data-sound="off", data-attacks="off" or data-picker="off"
// to the script tag to change the defaults.
import { mount } from './src/index.js';
import bleach from './packs/bleach/index.js';

const tag = [...document.querySelectorAll('script[src*="auto.js"]')].find(s => s.src.startsWith(new URL('./', import.meta.url).href));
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
