// All companion CSS, injected once by mount(). Flattened from the Vasu-Devs
// portfolio (plain.css, realms.css, work.css), keeping only the rules that won the
// cascade there. Colours are custom properties so a host page can restyle them:
//   --ac-ink, --ac-muted, --ac-line, --ac-page, --ac-accent, --ac-wash, --ac-z
export const css = `
.ac-root{--ac-ink:#16181d;--ac-muted:#6b7079;--ac-line:#16181d1f;--ac-page:#fffffff2;--ac-card:#ffffff;--ac-accent:#2d4bff;--ac-wash:#2d4bff14;--ac-z:2147483000}
@media (prefers-color-scheme:dark){.ac-root{--ac-ink:#eef0f3;--ac-muted:#9aa0aa;--ac-line:#ffffff24;--ac-page:#17181cf2;--ac-card:#1b1c20;--ac-accent:#8fa2ff;--ac-wash:#8fa2ff1f}}

/* Defensive reset: host pages' global rules (resets, frameworks) must not reshape the companion. */
.ac-root,.ac-root *,.ac-root *::before,.ac-root *::after{box-sizing:border-box!important}
.ac-root *{margin:0;padding:0;letter-spacing:normal;text-transform:none;font-style:normal}

/* The companion and its attack layer */
.ac-companion,.ac-field{position:fixed;top:0;left:0;pointer-events:none!important;z-index:var(--ac-z);user-select:none;-webkit-user-select:none}
.ac-companion{width:0;height:0;opacity:0;--facing:1}
.ac-companion.is-visible{opacity:1}
.ac-field{width:100%;height:100%;overflow:hidden;contain:strict;z-index:calc(var(--ac-z) - 1)}
.ac-hit{position:absolute;left:-32px;top:-32px;width:64px;height:64px;padding:0;margin:0;border:0;border-radius:12px;background:transparent;cursor:pointer;pointer-events:auto!important;color:inherit;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.ac-hit:focus-visible{outline:1px solid var(--ac-muted);outline-offset:2px}
.ac-companion:not(.is-visible) .ac-hit{visibility:hidden}
.ac-sprite{position:absolute;left:8px;top:8px;width:48px;height:48px;pointer-events:none;background-repeat:no-repeat;background-size:300% 300%;transform:scaleX(calc(var(--facing) * var(--frame-flip,1)));filter:drop-shadow(0 0 1px #ffffff90)}
.ac-companion[data-state=sleep]::after{content:'z';position:absolute;left:15px;top:-18px;color:var(--ac-muted);font:10px monospace}
.ac-companion[data-state=wave] .ac-sprite{animation:ac-hello .32s ease-in-out 2}
.ac-reply{position:absolute;bottom:26px;left:50%;transform:translateX(-50%);padding:4px 7px;border:1px solid var(--ac-line);border-radius:8px;background:var(--ac-page);color:var(--ac-ink);font:11px/1.4 system-ui,sans-serif;white-space:nowrap}
.ac-reply:empty{display:none}
.ac-effect{position:absolute;pointer-events:none;will-change:transform,opacity}
.ac-idle{position:absolute;top:-48px;left:12px;font-size:12px;color:#b9ddef;pointer-events:none;animation:ac-idle 2.4s ease both}
.ac-companion[data-state=attack] .ac-idle,.ac-companion[data-state=run] .ac-idle{display:none}
.ac-companion.is-docked{margin:0;padding:0;border:0;overflow:visible;background:transparent;color:var(--ac-ink);inset:auto;top:0;left:0;transition:none}
.ac-companion.is-docked::backdrop{display:none}
@keyframes ac-hello{50%{translate:0 -5px}}
@keyframes ac-idle{0%,100%{opacity:0;transform:translateY(0)}30%{opacity:.8}80%{opacity:.5;transform:translateY(-12px)}}

/* Entrances: gate (a paper-screen door), rift (a torn black opening), star (a light step) */
.ac-entrance{position:absolute;z-index:-1;pointer-events:none;transform:scale(var(--portal-scale,.64));transform-origin:50% 100%}
.ac-entrance i{display:none}
.ac-entrance.gate{width:112px;height:90px;left:-56px;top:-59px;box-sizing:border-box;border:3px solid #403d35;border-top-width:6px;background:#fffef2;overflow:visible;box-shadow:inset 0 0 0 2px #a49b80,0 3px 5px #0005;animation:ac-gate-presence 1.6s ease both;isolation:isolate}
.ac-entrance.gate i{display:block;position:absolute}
.gate .ac-gate-light{inset:0;background:linear-gradient(90deg,#dae7de,#fffef5 35% 65%,#dae7de);box-shadow:0 0 15px 3px #eafaff66;animation:ac-gate-light 1.6s ease both;z-index:-1}
.gate .ac-gate-door{top:0;bottom:0;width:50%;box-sizing:border-box;border:2px solid #524e42;background:repeating-linear-gradient(0deg,transparent 0 15px,#797360 15px 17px),repeating-linear-gradient(90deg,#e5e2cf 0 15px,#797360 15px 17px);box-shadow:inset 0 0 0 1px #c2baa1,1px 0 2px #0005;animation:1.6s cubic-bezier(.4,0,.2,1) both}
.gate .ac-gate-left{left:0;animation-name:ac-gate-left}
.gate .ac-gate-right{right:0;animation-name:ac-gate-right}
.gate .ac-gate-door::after{content:"";position:absolute;bottom:6px;top:65%;left:3px;right:3px;background:linear-gradient(90deg,#aaa58e,#cbc5aa);border:1px solid #77725e}
.gate .ac-gate-lintel{left:-9px;right:-9px;top:-11px;height:7px;background:#655f4c;border-top:2px solid #c0b89e;border-bottom:2px solid #332f29;box-shadow:0 2px 2px #0004}
.gate .ac-gate-threshold{left:-9px;right:-9px;bottom:-7px;height:6px;background:#a7a18b;border-bottom:3px solid #4b483c;transform:skewX(-12deg)}
.ac-entrance.rift{width:110px;height:85px;left:-55px;top:-50px;background:#030307;filter:drop-shadow(0 0 2px #d8e6f0);animation:ac-rift 1.6s ease both;clip-path:polygon(0 48%,15% 32%,24% 39%,36% 14%,48% 28%,60% 5%,68% 31%,83% 24%,100% 49%,88% 65%,73% 60%,63% 87%,50% 74%,39% 96%,27% 69%,14% 77%)}
.ac-entrance.star{width:60px;height:72px;left:-30px;top:-36px;background:linear-gradient(90deg,transparent,#a4eaff88,transparent);clip-path:polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%);animation:ac-star 1.6s ease both}
.ac-companion.is-entering[data-state=rest] .ac-sprite{animation:ac-step 1.6s ease both}
@keyframes ac-gate-left{0%,10%,94%,100%{transform:translateX(0)}35%,73%{transform:translateX(-60%)}}
@keyframes ac-gate-right{0%,10%,94%,100%{transform:translateX(0)}35%,73%{transform:translateX(60%)}}
@keyframes ac-gate-presence{0%{opacity:0;scale:.92}10%,90%{opacity:1;scale:1}100%{opacity:0;scale:1}}
@keyframes ac-gate-light{0%,10%,96%,100%{opacity:0}32%,73%{opacity:1}}
@keyframes ac-rift{0%,100%{opacity:0;scale:1 .02}20%,78%{opacity:1;scale:1 1}}
@keyframes ac-star{0%{opacity:0;transform:scaleX(.12)}30%{opacity:1;transform:scaleX(1)}70%{opacity:1}100%{opacity:0;transform:scaleX(.08)}}
@keyframes ac-step{0%,20%{translate:0 -5px;filter:drop-shadow(0 0 3px #fff)}50%,100%{translate:0 0;filter:drop-shadow(0 1px 1px #0005)}}

/* Picker: a chip that opens a character card */
.ac-menu{position:fixed;top:16px;right:16px;z-index:calc(var(--ac-z) - 2);font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-size:12px;line-height:1.4;color:var(--ac-ink)}
.ac-menu.is-inline{position:relative;top:auto;right:auto}
.ac-menu>summary{display:flex;align-items:center;gap:6px;min-height:40px;font-size:12px;line-height:1.4;padding:0 12px 0 6px;border:1px solid var(--ac-line);border-radius:999px;background:var(--ac-page);cursor:pointer;list-style:none;font-weight:600;white-space:nowrap;-webkit-tap-highlight-color:transparent}
.ac-menu>summary::-webkit-details-marker{display:none}
.ac-menu>summary:hover,.ac-menu[open]>summary{border-color:var(--ac-accent)}
.ac-chip{display:block;width:32px;height:32px;flex:0 0 32px;background:transparent 0 0/300% 300% no-repeat}
.ac-chip-name{max-width:110px;overflow:hidden;text-overflow:ellipsis}
.ac-drawer{position:absolute;right:0;top:calc(100% + 10px);width:min(340px,calc(100vw - 32px));box-sizing:border-box;padding:14px;border:1px solid var(--ac-line);border-radius:14px;background:var(--ac-card);box-shadow:0 20px 60px #0003;max-height:min(80dvh,560px);overflow:auto;scrollbar-width:none}
.ac-drawer::-webkit-scrollbar{display:none}
.ac-drawer button{font:inherit;color:inherit;background:none;cursor:pointer}
.ac-card{text-align:center;touch-action:pan-y}
.ac-card-top{display:flex;justify-content:space-between;font-size:11px;color:var(--ac-muted);padding:0 0 4px}
.ac-stage{display:flex;align-items:center;justify-content:space-between;min-height:140px;position:relative;background:radial-gradient(ellipse at 50% 70%,var(--ac-wash),transparent 68%)}
.ac-stage::after{content:'';position:absolute;bottom:12px;left:30%;right:30%;height:12px;border-radius:50%;background:var(--ac-accent);opacity:.12;filter:blur(6px);pointer-events:none}
.ac-art{display:block;width:140px;height:140px;background:0 0/300% 300% no-repeat;filter:drop-shadow(0 8px 10px #0002)}
.ac-stage button{margin:0;border:0;border-radius:50%;font-size:30px;line-height:1;width:40px;height:44px;padding:0;color:var(--ac-accent)}
.ac-stage button:hover{background:var(--ac-wash)}
.ac-name{font-size:24px;font-weight:600;letter-spacing:-.025em;line-height:1.3;margin:4px 0 2px}
.ac-technique{display:block;font-size:12px;line-height:1.6;color:var(--ac-muted);margin-bottom:8px}
.ac-roster{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:3px;padding:8px 0;border-top:1px solid var(--ac-line);border-bottom:1px solid var(--ac-line)}
.ac-roster button{margin:0;padding:0;min-width:0;height:38px;border:1px solid transparent;border-radius:6px}
.ac-roster button span{display:block;width:100%;height:100%;background:0 0/300% 300% no-repeat}
.ac-roster button[aria-pressed=true]{background:var(--ac-wash);border-color:var(--ac-accent)}
.ac-roster button:hover{background:var(--ac-wash)}
.ac-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:10px}
.ac-actions button{border:1px solid var(--ac-line);padding:6px 12px;min-height:34px;border-radius:24px;font-size:11px}
.ac-actions button[aria-pressed=false]{color:var(--ac-muted);border-style:dashed}
.ac-actions button:hover{background:var(--ac-wash)}
.ac-hint{margin:8px 0 0;font-size:11px;color:var(--ac-muted);text-align:center}
.has-docked-preview .ac-art{visibility:hidden}
@media (max-width:600px){.ac-roster{grid-template-columns:repeat(6,minmax(0,1fr))}.ac-roster button{height:44px}}

@media (prefers-reduced-motion:reduce){.ac-companion,.ac-field{display:none}}
`;
