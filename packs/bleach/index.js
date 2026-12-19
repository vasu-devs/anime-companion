// Bleach fan pack: 16 characters. Generated fan-art interpretations, not official assets.
// See ../../README.md ("About the Bleach pack") before publishing or using commercially.
const characters = {
  "ichigo": {
    "name": "Ichigo",
    "greeting": "Hey!",
    "technique": "Zangetsu · Getsuga Tenshō",
    "atlas": "ichigo.webp",
    "run": "ichigo-run.webp",
    "effect": "effects/ichigo.webp",
    "attack": {
      "size": 160,
      "duration": 460,
      "reach": 100
    },
    "entrance": "gate",
    "heightCm": 174,
    "standingHeightFraction": 0.94141,
    "standingBottomFraction": 0.96875
  },
  "rukia": {
    "name": "Rukia",
    "greeting": "Hello!",
    "technique": "Sode no Shirayuki · ice slash",
    "atlas": "rukia.webp",
    "effect": "effects/rukia.webp",
    "attack": {
      "size": 160,
      "duration": 520,
      "reach": 65
    },
    "entrance": "gate",
    "idle": "❄",
    "heightCm": 144,
    "standingHeightFraction": 0.95703,
    "standingBottomFraction": 0.96094
  },
  "renji": {
    "name": "Renji",
    "greeting": "Yo!",
    "technique": "Zabimaru · extending slash",
    "atlas": "renji.webp",
    "run": "renji-run.webp",
    "effect": "effects/renji.webp",
    "attack": {
      "size": 150,
      "duration": 440,
      "reach": 35
    },
    "entrance": "gate",
    "heightCm": 188,
    "standingHeightFraction": 0.98828,
    "standingBottomFraction": 0.98828
  },
  "uryu": {
    "name": "Uryū",
    "greeting": "Hello.",
    "technique": "Heilig Bogen · reishi arrow",
    "atlas": "tybw-uryu.webp",
    "effect": "effects/uryu.webp",
    "attack": {
      "size": 150,
      "duration": 360,
      "reach": 180
    },
    "entrance": "star",
    "idle": "✧",
    "heightCm": 177,
    "standingHeightFraction": 0.97266,
    "standingBottomFraction": 1
  },
  "orihime": {
    "name": "Orihime",
    "greeting": "Hi!",
    "technique": "Shun Shun Rikka · Santen Kesshun",
    "atlas": "tybw-orihime.webp",
    "effect": "effects/orihime.webp",
    "attack": {
      "size": 140,
      "duration": 640,
      "reach": 0,
      "mode": "local"
    },
    "entrance": "gate",
    "idle": "♡",
    "heightCm": 157,
    "standingHeightFraction": 0.97266,
    "standingBottomFraction": 0.99219
  },
  "chad": {
    "name": "Chad",
    "greeting": "Hey.",
    "technique": "Brazo Derecha de Gigante · punch",
    "atlas": "tybw-chad.webp",
    "effect": "effects/chad.webp",
    "attack": {
      "size": 140,
      "duration": 380,
      "reach": 24
    },
    "entrance": "gate",
    "heightCm": 197,
    "standingHeightFraction": 0.98047,
    "standingBottomFraction": 1
  },
  "urahara": {
    "name": "Urahara",
    "greeting": "Welcome!",
    "technique": "Benihime · crimson slash",
    "atlas": "tybw-urahara.webp",
    "effect": "effects/urahara.webp",
    "attack": {
      "size": 160,
      "duration": 430,
      "reach": 100
    },
    "entrance": "gate",
    "heightCm": 183,
    "standingHeightFraction": 0.97656,
    "standingBottomFraction": 1
  },
  "yoruichi": {
    "name": "Yoruichi",
    "greeting": "Too slow!",
    "technique": "Shunkō · lightning strike",
    "atlas": "tybw-yoruichi.webp",
    "effect": "effects/yoruichi.webp",
    "attack": {
      "size": 112,
      "duration": 400,
      "reach": 0,
      "inPlace": true,
      "mode": "local"
    },
    "entrance": "gate",
    "idle": "⌁",
    "heightCm": 156,
    "standingHeightFraction": 0.97656,
    "standingBottomFraction": 1
  },
  "byakuya": {
    "name": "Byakuya",
    "greeting": "Greetings.",
    "technique": "Senbonzakura · petal blades",
    "atlas": "tybw-byakuya.webp",
    "effect": "effects/byakuya.webp",
    "attack": {
      "size": 170,
      "duration": 540,
      "reach": 70
    },
    "entrance": "gate",
    "idle": "✧ ﹅ ✧",
    "heightCm": 180,
    "standingHeightFraction": 0.9375,
    "standingBottomFraction": 0.98047
  },
  "toshiro": {
    "name": "Tōshirō",
    "greeting": "Stay sharp.",
    "technique": "Hyōrinmaru · ice dragon",
    "atlas": "tybw-toshiro.webp",
    "effect": "effects/toshiro.webp",
    "attack": {
      "size": 185,
      "duration": 540,
      "reach": 100
    },
    "entrance": "gate",
    "idle": "❄",
    "heightCm": 133,
    "standingHeightFraction": 0.95703,
    "standingBottomFraction": 0.98047
  },
  "kenpachi": {
    "name": "Kenpachi",
    "greeting": "Ready?",
    "technique": "Nozarashi · cleaving strike",
    "atlas": "tybw-kenpachi.webp",
    "effect": "effects/kenpachi.webp",
    "attack": {
      "size": 155,
      "duration": 360,
      "reach": 0,
      "mode": "local"
    },
    "entrance": "gate",
    "heightCm": 202,
    "standingHeightFraction": 0.92188,
    "standingBottomFraction": 0.96094
  },
  "shunsui": {
    "name": "Shunsui",
    "greeting": "Take it easy.",
    "technique": "Katen Kyōkotsu · Kageoni",
    "atlas": "tybw-shunsui.webp",
    "effect": "effects/shunsui.webp",
    "attack": {
      "size": 135,
      "duration": 480,
      "reach": 0,
      "mode": "target"
    },
    "entrance": "gate",
    "heightCm": 192,
    "standingHeightFraction": 0.93359,
    "standingBottomFraction": 0.96484
  },
  "aizen": {
    "name": "Aizen",
    "greeting": "I see.",
    "technique": "Hadō 90 · Kurohitsugi",
    "atlas": "tybw-aizen.webp",
    "drift": true,
    "effect": "effects/aizen.webp",
    "attack": {
      "size": 155,
      "duration": 680,
      "reach": 0,
      "mode": "target"
    },
    "entrance": "gate",
    "heightCm": 186,
    "standingHeightFraction": 0.89453,
    "standingBottomFraction": 0.96875
  },
  "yhwach": {
    "name": "Yhwach",
    "greeting": "Kneel.",
    "technique": "Reishi sword · slash",
    "atlas": "tybw-yhwach.webp",
    "effect": "effects/yhwach.webp",
    "attack": {
      "size": 150,
      "duration": 380,
      "reach": 0,
      "mode": "local"
    },
    "entrance": "star",
    "heightCm": 200,
    "standingHeightFraction": 0.96484,
    "standingBottomFraction": 0.98438
  },
  "grimmjow": {
    "name": "Grimmjow",
    "greeting": "You ready?",
    "technique": "Cero · red blast",
    "atlas": "tybw-grimmjow.webp",
    "effect": "effects/grimmjow.webp",
    "attack": {
      "size": 180,
      "duration": 480,
      "reach": 85
    },
    "entrance": "rift",
    "heightCm": 186,
    "standingHeightFraction": 0.95312,
    "standingBottomFraction": 1
  },
  "ichigo-tybw": {
    "name": "Ichigo · TYBW",
    "greeting": "Let’s go!",
    "technique": "Dual Zangetsu · Getsuga Jūjishō",
    "atlas": "tybw-ichigo-tybw.webp",
    "effect": "effects/ichigo-tybw.webp",
    "attack": {
      "size": 170,
      "duration": 460,
      "reach": 100
    },
    "entrance": "gate",
    "heightCm": 181,
    "standingHeightFraction": 0.95312,
    "standingBottomFraction": 0.98047
  }
};

// Plain string work, not new URL('./sprites/', import.meta.url): webpack
// tries to bundle that folder as an asset and fails the build. Bundled apps pass assetBase.
const here = import.meta.url;
export default { name: 'bleach', base: here.slice(0, here.lastIndexOf('/') + 1) + 'sprites/', characters };
