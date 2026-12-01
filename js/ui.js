/*
 * PC Builder 3D – ui.js
 * The whole HTML interface, floating over the full-window 3D view:
 * dock, draggable windows (shop, tasks, check, grade), toasts, objective
 * hint, controls legend, tooltip, the About / splash screen and the
 * confirm dialog.
 * Author:  Andrii Kolomiiets
 * Version: 3.0, 2026-12-01
 */
import { addMessages, t, getLang, setLang, onLangChange } from './i18n.js';
import { CATEGORIES, CATALOG, partSpec, checkBuild } from './parts.js';

// ============================================================
// Texts. "[...]" in a controls line is drawn as a key cap.
// ============================================================
addMessages({
  en: {
    'ui.title': 'PC Builder 3D',
    'ui.close': 'Close',
    'ui.dock': 'Main menu',
    'ui.dock.shop': 'Shop',
    'ui.dock.tasks': 'Tasks',
    'ui.dock.check': 'Check',
    'ui.dock.power': 'Power',
    'ui.dock.powerOff': 'Turn off',
    'ui.dock.camera': 'Camera',
    'ui.dock.settings': 'Settings',
    'ui.dock.sound': 'Sound',
    'ui.dock.muted': 'Muted',
    'ui.dock.keys': 'Controls',
    'ui.dock.lang': 'Language',
    'ui.dock.reset': 'Reset',
    'ui.dock.about': 'About',
    'ui.shop.title': 'Parts shop',
    'ui.shop.all': 'All',
    'ui.shop.owned': 'Owned {n}×',
    'ui.shop.add': 'Add {name} to the cart',
    'ui.shop.less': 'Take one {name} out of the cart',
    'ui.shop.cart': 'Cart',
    'ui.shop.empty': 'The cart is empty. Add parts with the + button.',
    'ui.shop.total': 'Total',
    'ui.shop.spent': 'Spent so far',
    'ui.shop.order': 'Order',
    'ui.shop.ordered': 'Order for {sum} placed. The delivery box arrives on the side table.',
    'ui.tasks.title': 'Tasks',
    'ui.tasks.progress': '{done} of {all} done',
    'ui.tasks.allDone': 'All tasks done',
    'ui.check.title': 'Build check',
    'ui.check.pass': 'The build can start. Press Power.',
    'ui.check.fail.one': '{n} problem to fix before the PC can start.',
    'ui.check.fail.other': '{n} problems to fix before the PC can start.',
    'ui.grade.title': 'Build grade',
    'ui.grade.score': 'points out of 100',
    'ui.grade.again': 'Build another',
    'ui.confirm.title': 'Start a new build?',
    'ui.confirm.text': 'All parts, cables and your progress will be removed. This cannot be undone.',
    'ui.confirm.yes': 'Remove everything',
    'ui.confirm.no': 'Cancel',
    'ui.about.eyebrow': 'Semester project · Počítačová grafika',
    'ui.about.intro': 'Build a working computer: order parts in the shop, unpack the delivery, put the parts into the case, screw them down, plug in the cables and turn the PC on. At the end the build gets a grade.',
    'ui.about.author': 'Author',
    'ui.about.author.v': 'Andrii Kolomiiets',
    'ui.about.dept': 'Department',
    'ui.about.dept.v': 'Katedra počítačov a informatiky, FEI, Technická univerzita v Košiciach',
    'ui.about.course': 'Course',
    'ui.about.course.v': 'Počítačová grafika',
    'ui.about.year': 'School year',
    'ui.about.year.v': '2026/2027',
    'ui.about.controls': 'Controls',
    'ui.about.c.orbit': '[Left drag] rotates the view, [Wheel] zooms, [Right drag] moves the view',
    'ui.about.c.box': '[Click] the delivery box to unpack it',
    'ui.about.c.carry': '[Click] a part to pick it up, then [Click] a highlighted slot to put it in',
    'ui.about.c.manual': '[Click] screws, the socket lever, thermal paste, cables and the PSU switch to do each step by hand',
    'ui.about.c.fly': '[C] switches between the orbit and the free camera: [W A S D] move, [Q] [E] go down / up, hold the [Right mouse button] to look around',
    'ui.about.c.esc': '[Esc] puts back the part you hold or closes the top window; windows move by their title bar',
    'ui.about.c.settings': '[Settings] opens the scene panel (lights, materials, shadows, cameras, fog), [H] hides the controls legend',
    'ui.keys.pick': 'Pick up a part',
    'ui.keys.ring': 'Glowing ring: screw, lever, paste, switch',
    'ui.keys.plug': 'Grab a cable plug',
    'ui.keys.install': 'Put into a green slot',
    'ui.keys.putDown': 'Put down on the table',
    'ui.keys.putBack': 'Put back',
    'ui.keys.connect': 'Plug into the glowing port',
    'ui.keys.dropCable': 'Drop the cable',
    'ui.keys.running': 'The PC is on: turn it off to change parts',
    'ui.keys.rotate': 'Rotate the view',
    'ui.keys.pan': 'Pan',
    'ui.keys.zoom': 'Zoom',
    'ui.keys.move': 'Move the view',
    'ui.keys.free': 'Free camera',
    'ui.keys.look': 'Look around',
    'ui.keys.fly': 'Fly',
    'ui.keys.updown': 'Down / up',
    'ui.keys.orbit': 'Orbit camera',
    'ui.keys.hide': 'Hide controls',
    'ui.about.start': 'Start building',
    'ui.about.continue': 'Continue',
  },
  sk: {
    'ui.close': 'Zavrieť',
    'ui.dock': 'Hlavná ponuka',
    'ui.dock.shop': 'Obchod',
    'ui.dock.tasks': 'Úlohy',
    'ui.dock.check': 'Kontrola',
    'ui.dock.power': 'Zapnúť',
    'ui.dock.powerOff': 'Vypnúť',
    'ui.dock.camera': 'Kamera',
    'ui.dock.settings': 'Nastavenia',
    'ui.dock.sound': 'Zvuk',
    'ui.dock.muted': 'Stlmené',
    'ui.dock.keys': 'Ovládanie',
    'ui.dock.lang': 'Jazyk',
    'ui.dock.reset': 'Odznova',
    'ui.dock.about': 'O hre',
    'ui.shop.title': 'Obchod s dielmi',
    'ui.shop.all': 'Všetko',
    'ui.shop.owned': 'Kúpené {n}×',
    'ui.shop.add': 'Pridať {name} do košíka',
    'ui.shop.less': 'Odobrať jeden kus {name} z košíka',
    'ui.shop.cart': 'Košík',
    'ui.shop.empty': 'Košík je prázdny. Diely pridáte tlačidlom +.',
    'ui.shop.total': 'Spolu',
    'ui.shop.spent': 'Doteraz minuté',
    'ui.shop.order': 'Objednať',
    'ui.shop.ordered': 'Objednávka za {sum} je odoslaná. Balík príde na bočný stolík.',
    'ui.tasks.title': 'Úlohy',
    'ui.tasks.progress': 'Hotovo {done} z {all}',
    'ui.tasks.allDone': 'Všetky úlohy sú hotové',
    'ui.check.title': 'Kontrola zostavy',
    'ui.check.pass': 'Zostava sa dá spustiť. Stlačte Zapnúť.',
    'ui.check.fail.one': 'Pred spustením počítača treba opraviť {n} problém.',
    'ui.check.fail.few': 'Pred spustením počítača treba opraviť {n} problémy.',
    'ui.check.fail.other': 'Pred spustením počítača treba opraviť {n} problémov.',
    'ui.grade.title': 'Hodnotenie zostavy',
    'ui.grade.score': 'bodov zo 100',
    'ui.grade.again': 'Postaviť ďalší',
    'ui.confirm.title': 'Začať novú zostavu?',
    'ui.confirm.text': 'Všetky diely, káble aj váš postup sa odstránia. Tento krok sa nedá vrátiť späť.',
    'ui.confirm.yes': 'Odstrániť všetko',
    'ui.confirm.no': 'Zrušiť',
    'ui.about.eyebrow': 'Semestrálny projekt · Počítačová grafika',
    'ui.about.intro': 'Poskladajte funkčný počítač: objednajte diely v obchode, rozbaľte zásielku, vložte diely do skrinky, priskrutkujte ich, zapojte káble a počítač zapnite. Na konci dostane zostava známku.',
    'ui.about.author': 'Autor',
    'ui.about.dept': 'Katedra',
    'ui.about.course': 'Predmet',
    'ui.about.year': 'Školský rok',
    'ui.about.controls': 'Ovládanie',
    'ui.about.c.orbit': '[Ťahanie ľavým tlačidlom] otáča pohľad, [Koliesko] približuje, [Ťahanie pravým tlačidlom] posúva pohľad',
    'ui.about.c.box': '[Kliknutie] na doručený balík ho rozbalí',
    'ui.about.c.carry': '[Kliknutie] na diel ho zdvihne, [Kliknutie] na zvýraznený slot ho vloží',
    'ui.about.c.manual': '[Kliknutie] na skrutky, páčku pätice, teplovodivú pastu, káble a vypínač zdroja vykoná každý krok ručne',
    'ui.about.c.fly': '[C] prepína medzi orbitálnou a voľnou kamerou: [W A S D] pohyb, [Q] [E] dole / hore, podržaním [Pravého tlačidla myši] sa rozhliadate',
    'ui.about.c.esc': '[Esc] vráti držaný diel späť alebo zavrie vrchné okno; okná sa presúvajú za záhlavie',
    'ui.about.c.settings': '[Nastavenia] otvoria panel scény (svetlá, materiály, tiene, kamery, hmla), [H] skryje prehľad ovládania',
    'ui.keys.pick': 'Zdvihnúť diel',
    'ui.keys.ring': 'Svietiaci krúžok: skrutka, páčka, pasta, vypínač',
    'ui.keys.plug': 'Chytiť konektor kábla',
    'ui.keys.install': 'Vložiť do zeleného slotu',
    'ui.keys.putDown': 'Položiť na stôl',
    'ui.keys.putBack': 'Vrátiť späť',
    'ui.keys.connect': 'Zapojiť do svietiaceho konektora',
    'ui.keys.dropCable': 'Pustiť kábel',
    'ui.keys.running': 'Počítač beží: pred výmenou dielov ho vypnite',
    'ui.keys.rotate': 'Otáčať pohľad',
    'ui.keys.pan': 'Posúvať',
    'ui.keys.zoom': 'Priblížiť / oddialiť',
    'ui.keys.move': 'Pohyb pohľadu',
    'ui.keys.free': 'Voľná kamera',
    'ui.keys.look': 'Rozhliadať sa',
    'ui.keys.fly': 'Lietať',
    'ui.keys.updown': 'Dole / hore',
    'ui.keys.orbit': 'Orbitálna kamera',
    'ui.keys.hide': 'Skryť ovládanie',
    'ui.about.start': 'Začať stavať',
    'ui.about.continue': 'Pokračovať',
  },
});

// ============================================================
// Constants
// ============================================================
// Inline icons: 24 × 24, drawn with the text colour
const ICONS = {
  shop: '<path d="M3 4h2.2l2.3 10.5h9.8L19.5 7H6.4"/><circle cx="9" cy="18.5" r="1.4"/><circle cx="16.5" cy="18.5" r="1.4"/>',
  tasks: '<path d="M4 6.5 5.5 8 8 5.5M4 12.5 5.5 14 8 11.5M4 18.5 5.5 20 8 17.5M11.5 7H20M11.5 13H20M11.5 19H20"/>',
  check: '<path d="M12 3l7 3v5.5c0 4.3-2.9 7.6-7 9.5-4.1-1.9-7-5.2-7-9.5V6l7-3z"/><path d="M8.8 12.2l2.3 2.3 4.2-4.6"/>',
  power: '<path d="M12 3.5v8"/><path d="M7.2 6.6a7.5 7.5 0 1 0 9.6 0"/>',
  camera: '<rect x="3" y="7" width="12" height="10" rx="2"/><path d="M15 10.5l6-3v9l-6-3"/>',
  settings: '<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>',
  sound: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/>',
  muted: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
  reset: '<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5"/><path d="M4 4.5V9h4.5"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.4"/>',
  ok: '<circle cx="12" cy="12" r="8.5"/><path d="M8.3 12.3l2.5 2.5 4.9-5.3"/>',
  warn: '<path d="M12 4l9 15.5H3L12 4z"/><path d="M12 10v4.5M12 17v.3"/>',
  error: '<circle cx="12" cy="12" r="8.5"/><path d="M9 9l6 6M15 9l-6 6"/>',
  close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  tick: '<path d="M5.5 12.5l4.2 4.2 8.8-9.4"/>',
  plus: '<path d="M12 6v12M6 12h12"/>',
  minus: '<path d="M6 12h12"/>',
};
ICONS.about = ICONS.info;
ICONS.keys = '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6.5 10h.01M10.2 10h.01M13.8 10h.01M17.5 10h.01M7.5 14h9"/>';

// Mouse pictures of the controls legend (16 × 22): what is drawn inside the body, the used part has class "on"
const MOUSE = {
  lmb: '<path class="on" d="M8 1.5A6.5 6.5 0 0 0 1.5 8v1H8z"/><path d="M8 1.5V9M1.5 9h13"/>',
  rmb: '<path class="on" d="M8 1.5A6.5 6.5 0 0 1 14.5 8v1H8z"/><path d="M8 1.5V9M1.5 9h13"/>',
  wheel: '<rect class="on" x="6.4" y="4" width="3.2" height="6.5" rx="1.6"/>',
};
// Legend lines [chips, text key] per game mode ('running' = idle with the PC on) and per camera mode.
// A chip is a mouse picture ('lmb' | 'rmb' | 'wheel', '+drag' = while moving the mouse) or the text of a keycap.
const LEGEND = {
  idle: [[['lmb'], 'pick'], [['lmb'], 'ring'], [['lmb'], 'plug']],
  carry: [[['lmb'], 'install'], [['lmb'], 'putDown'], [['Esc'], 'putBack']],
  cable: [[['lmb'], 'connect'], [['Esc'], 'dropCable']],
  running: [[[], 'running']],
  orbit: [[['lmb+drag'], 'rotate'], [['rmb+drag'], 'pan'], [['wheel'], 'zoom'], [['W', 'A', 'S', 'D'], 'move'], [['C'], 'free']],
  free: [[['rmb+drag'], 'look'], [['W', 'A', 'S', 'D'], 'fly'], [['Q', 'E'], 'updown'], [['C'], 'orbit']],
};
const LEGEND_MS = 250;          // how often the legend looks at the game state
const LEGEND_KEY = 'pcb-ui-legend';
const LANGS = ['en', 'sk'];
const CONTROLS = ['orbit', 'box', 'carry', 'manual', 'fly', 'esc', 'settings']; // lines of the controls list
const TYPE_LIMIT = { ram: 4 };  // pieces of one type per order; other types: 1
const TOAST_MS = { info: 3500, ok: 3500, warn: 5500, error: 7000 }; // time on screen per level
const MAX_TOASTS = 4;
const EDGE = 8;                 // px kept between a window and the screen edge
const POS_KEY = 'pcb-ui-windows';
const RING = 2 * Math.PI * 52;  // circumference of the grade ring
const GRADE_MS = 1300;          // length of the grade animation
const REFRESH_EVENTS = ['ordered', 'installed', 'removed', 'buildChanged', 'power', 'reset'];

// ============================================================
// DOM helpers
// ============================================================
// Creates an element.
// in:  tag, attrs – { class, text, on<event>: fn, any attribute; false / null skips it }, children – nodes or strings
// out: the element
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value === false || value == null) continue;
    if (name === 'text') node.textContent = value;
    else if (name.startsWith('on')) node.addEventListener(name.slice(2), value);
    else node.setAttribute(name, value === true ? '' : value);
  }
  node.append(...children.filter(child => child !== false && child != null));
  return node;
}

// out: a span with the inline SVG icon of that name
function icon(name) {
  const span = el('span', { class: 'ico', 'aria-hidden': 'true' });
  span.innerHTML = `<svg viewBox="0 0 24 24">${ICONS[name]}</svg>`;
  return span;
}

// out: chip of the controls legend for a token of LEGEND: mouse picture or keycap
function legendChip(token) {
  const [button, dragged] = token.split('+');
  if (!MOUSE[button]) return el('kbd', { text: token });
  const node = el('span', { class: 'mouse' });
  node.innerHTML = `<svg viewBox="0 0 16 22"><rect x="1.5" y="1.5" width="13" height="19" rx="6.5"/>${MOUSE[button]}</svg>`
    + (dragged ? '<svg viewBox="0 0 16 22"><path d="M2 11h12M2 11l3-3M2 11l3 3M14 11l-3-3M14 11l-3 3"/></svg>' : '');
  return node;
}

// Redraws a part of the page and puts the keyboard focus back on the element
// with the same data-key (on its enabled neighbour if it got disabled).
// in:  container – element, draw – function
function keepFocus(container, draw) {
  const key = container.contains(document.activeElement) ? document.activeElement.dataset.key : null;
  draw();
  const target = key && container.querySelector(`[data-key="${CSS.escape(key)}"]`);
  (target?.disabled ? target.parentElement.querySelector('button:enabled') : target)?.focus();
}

// Moves a window, keeping it inside the screen. in: node, x / y – wanted left / top in px
function moveInside(node, x, y) {
  node.style.left = `${Math.max(EDGE, Math.min(x, innerWidth - node.offsetWidth - EDGE))}px`;
  node.style.top = `${Math.max(EDGE, Math.min(y, innerHeight - node.offsetHeight - EDGE))}px`;
}

// out: price text in euro, written the way the current language does it
function money(eur) {
  const locale = getLang() === 'sk' ? 'sk-SK' : 'en-IE';
  return new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(eur);
}

// out: 'one' | 'few' | 'other' – which plural text fits the number n
function pluralForm(n) {
  const form = new Intl.PluralRules(getLang()).select(n);
  return form === 'one' || form === 'few' ? form : 'other';
}

// out: text split at "[...]" marks, the marked pieces as <kbd> elements
function withKeys(text) {
  return text.split(/\[([^\]]+)\]/).map((piece, i) => (i % 2 ? el('kbd', { text: piece }) : piece));
}

// out: saved window positions { id: { x, y } }
function loadPositions() {
  try {
    return JSON.parse(localStorage.getItem(POS_KEY)) ?? {};
  } catch {
    return {};
  }
}

// ============================================================
// in:  ctx – shared context from main.js (ctx.actions and ctx.game are
//      only read later, at click / refresh time)
// out: ui – { toast, setHint, showCheck, showGrade, setPowered, refresh, showTooltip }
// ============================================================
export function initUI(ctx) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const hud = el('div', { id: 'hud' });         // dock, windows, toasts: off while a dialog is open
  const overlay = el('div', { class: 'overlay', 'data-ui': true, hidden: true });
  document.documentElement.lang = getLang();
  document.body.append(hud, overlay);

  // ============================================================
  // Language switch (used in the dock and on the splash screen)
  // ============================================================
  // out: EN | SK switch element
  function langSwitch() {
    return el('div', { class: 'seg', role: 'group', 'aria-label': t('ui.dock.lang') }, ...LANGS.map(code => el('button', {
      type: 'button', text: code.toUpperCase(), lang: code, 'aria-pressed': String(code === getLang()), 'data-key': `lang:${code}`,
      onclick: () => setLang(code),
    })));
  }

  // ============================================================
  // Toasts, objective hint, controls legend, tooltip
  // ============================================================
  const toastBox = el('div', { class: 'toasts', 'data-ui': true, 'aria-live': 'polite' });
  const toastTimers = new WeakMap();
  const hintIcon = icon('info');
  const hintStep = el('b');
  const hintText = el('span');
  const hint = el('div', { class: 'hint glass', 'data-ui': true, role: 'status', hidden: true }, hintIcon, hintStep, hintText);
  const legend = el('div', { class: 'legend', 'data-ui': true });
  let legendShown = localStorage.getItem(LEGEND_KEY) !== '0';
  let legendState = ''; // what the legend was last drawn for
  const tip = el('div', { class: 'tooltip glass', 'data-ui': true, role: 'tooltip', hidden: true });
  hud.append(toastBox, hint, legend, tip);

  // Fades a toast out and removes it. in: node – toast element
  function dismissToast(node) {
    clearTimeout(toastTimers.get(node));
    node.classList.add('out');
    setTimeout(() => node.remove(), 220);
  }

  // Shows a short message at the top of the screen; the same text shown
  // again only restarts its timer. in: text, level – 'info' | 'ok' | 'warn' | 'error'
  function toast(text, level = 'info') {
    const tone = level in TOAST_MS ? level : 'info';
    let node = [...toastBox.children].find(n => n.dataset.text === text && !n.classList.contains('out'));
    if (!node) {
      node = el('div', { class: `toast glass t-${tone}`, role: tone === 'error' ? 'alert' : 'status', 'data-text': text, onclick: () => dismissToast(node) },
        icon(tone), el('span', { text }));
      toastBox.append(node);
      [...toastBox.children].slice(0, -MAX_TOASTS).forEach(old => old.remove());
    }
    clearTimeout(toastTimers.get(node));
    toastTimers.set(node, setTimeout(() => dismissToast(node), TOAST_MS[tone]));
  }

  // Shows the objective line above the dock; a leading step counter ("3/18 ...")
  // becomes a badge. in: text – empty or null hides it
  function setHint(text) {
    const [, done, all, rest] = /^\s*(\d+)\s*\/\s*(\d+)[\s:.·–-]*(.*)$/s.exec(text ?? '') ?? [];
    hint.hidden = !text;
    hintIcon.hidden = !!all;
    hintStep.hidden = !all;
    hintStep.textContent = all ? `${done}/${all}` : '';
    hintText.textContent = rest ?? text ?? '';
  }

  // Redraws the controls legend (and the Camera button state) when the game mode,
  // the camera, the power state or the language changed
  function syncLegend() {
    const build = ctx.mode === 'idle' && ctx.game.powered ? 'running' : ctx.mode;
    const camera = ctx.cameraMode === 'free' ? 'free' : 'orbit';
    const state = [legendShown && !guiShown, build, camera, getLang()].join();
    if (state === legendState) return;
    legendState = state;
    dockBtns.camera.setAttribute('aria-pressed', String(camera === 'free'));
    legend.hidden = !legendShown || guiShown; // the settings panel needs that corner
    legend.replaceChildren(...[...(LEGEND[build] ?? []), ...LEGEND[camera], [['H'], 'hide']].flatMap(([chips, key]) => [
      el('span', { class: 'keys' }, ...chips.map(legendChip)),
      el('span', { text: t(`ui.keys.${key}`) }),
    ]));
  }

  // Dock button / H key: shows or hides the controls legend and remembers the choice
  function toggleLegend() {
    legendShown = !legendShown;
    localStorage.setItem(LEGEND_KEY, legendShown ? '1' : '0');
    syncLegend();
    syncDock();
  }

  // Shows a label next to the pointer. in: text – null hides it, x / y – client coordinates
  function showTooltip(text, x = 0, y = 0) {
    tip.hidden = !text;
    if (!text) return;
    tip.textContent = text;
    tip.style.left = `${Math.min(x + 14, innerWidth - tip.offsetWidth - EDGE)}px`;
    tip.style.top = `${Math.min(y + 18, innerHeight - tip.offsetHeight - EDGE)}px`;
  }

  // ============================================================
  // Window system: draggable, closable, front on click, kept on screen
  // ============================================================
  const positions = loadPositions();
  const wins = {};
  const fitter = new ResizeObserver(entries => entries.forEach(entry => wins[entry.target.dataset.win].fit()));
  let zTop = 20;

  // Creates a hidden window.
  // in:  id, iconName, titleKey, place(w, h) -> first { x, y }, render() – fills win.body
  // out: win – { body, isOpen(), order(), fit(), draw(), open(), close(), toggle() }
  function makeWindow(id, iconName, titleKey, place, render) {
    const title = el('h2', { id: `win-${id}-title` });
    const closeBtn = el('button', { class: 'icon-btn', type: 'button', 'data-key': 'close', onclick: () => win.close() }, icon('close'));
    const bar = el('header', { class: 'win-bar' }, icon(iconName), title, closeBtn);
    const body = el('div', { class: 'win-body' });
    const node = el('section', { class: `win glass win-${id}`, 'data-ui': true, 'data-win': id, role: 'dialog', 'aria-labelledby': title.id, hidden: true }, bar, body);
    const toFront = () => (node.style.zIndex = ++zTop);
    const win = {
      body,
      isOpen: () => !node.hidden,
      order: () => Number(node.style.zIndex),
      fit: () => win.isOpen() && moveInside(node, node.offsetLeft, node.offsetTop),
      // Redraws the title and the content in the current language
      draw() {
        title.textContent = t(titleKey);
        closeBtn.title = t('ui.close');
        closeBtn.setAttribute('aria-label', t('ui.close'));
        keepFocus(node, render);
      },
      // Shows the window (at its remembered place) and brings it to the front
      open() {
        const wasClosed = node.hidden;
        node.hidden = false;
        win.draw();
        if (wasClosed) {
          const at = positions[id] ?? place(node.offsetWidth, node.offsetHeight);
          moveInside(node, at.x, at.y);
        }
        toFront();
        syncDock();
      },
      close() {
        node.hidden = true;
        syncDock();
      },
      toggle: () => (win.isOpen() ? win.close() : win.open()),
    };

    node.addEventListener('pointerdown', toFront, true);
    bar.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.target.closest('button')) return;
      const dx = e.clientX - node.offsetLeft;
      const dy = e.clientY - node.offsetTop;
      const move = ev => moveInside(node, ev.clientX - dx, ev.clientY - dy);
      bar.setPointerCapture(e.pointerId);
      bar.addEventListener('pointermove', move);
      bar.addEventListener('lostpointercapture', () => {
        bar.removeEventListener('pointermove', move);
        positions[id] = { x: node.offsetLeft, y: node.offsetTop };
        localStorage.setItem(POS_KEY, JSON.stringify(positions));
      }, { once: true });
    });
    fitter.observe(node);
    hud.append(node);
    return win;
  }

  const centred = (w, h) => ({ x: (innerWidth - w) / 2, y: (innerHeight - h) / 2 - 40 });
  wins.shop = makeWindow('shop', 'shop', 'ui.shop.title', centred, renderShop);
  wins.tasks = makeWindow('tasks', 'tasks', 'ui.tasks.title', () => ({ x: 16, y: 16 }), renderTasks);
  wins.check = makeWindow('check', 'check', 'ui.check.title', w => ({ x: innerWidth - w - 16, y: 16 }), renderCheck);
  wins.grade = makeWindow('grade', 'power', 'ui.grade.title', centred, renderGrade);
  window.addEventListener('resize', () => Object.values(wins).forEach(win => win.fit()));

  // ============================================================
  // Shop window: category tabs, part cards, cart
  // ============================================================
  const cart = new Map(); // part id -> pieces
  const shop = { tab: CATEGORIES[0].type, brand: null };
  const tabsEl = el('div', { class: 'shop-tabs', role: 'tablist', 'aria-orientation': 'vertical' });
  const chipsEl = el('div', { class: 'chips' });
  const cardsEl = el('div', { class: 'cards' });
  const cartList = el('ul', { class: 'cart-list' });
  const cartEl = el('aside', { class: 'shop-cart' });
  wins.shop.body.append(tabsEl, el('div', { class: 'shop-main' }, chipsEl, cardsEl), cartEl);

  const limitOf = type => TYPE_LIMIT[type] ?? 1;
  const cartItems = () => [...cart].map(([id, qty]) => ({ part: CATALOG.find(p => p.id === id), qty }));
  const cartCount = type => cartItems().reduce((n, item) => n + (item.part.type === type ? item.qty : 0), 0);
  const cartTotal = () => cartItems().reduce((sum, item) => sum + item.part.price * item.qty, 0);

  // Adds one piece to the cart or takes one out. A type that allows a
  // single piece per order swaps the earlier choice. in: part, delta – +1 | −1
  function changeQty(part, delta) {
    const have = cart.get(part.id) ?? 0;
    if (delta < 0) {
      if (have > 1) cart.set(part.id, have - 1);
      else cart.delete(part.id);
    } else if (limitOf(part.type) === 1) {
      cartItems().forEach(item => item.part.type === part.type && cart.delete(item.part.id));
      cart.set(part.id, 1);
    } else if (cartCount(part.type) < limitOf(part.type)) {
      cart.set(part.id, have + 1);
    }
    wins.shop.draw();
  }

  // Sends the cart to the game; core answers false when it refuses the order
  function placeOrder() {
    const sum = cartTotal();
    if (!cart.size || ctx.actions.order(cartItems()) === false) return;
    cart.clear();
    wins.shop.close();
    toast(t('ui.shop.ordered', { sum: money(sum) }), 'ok');
    refresh();
  }

  // in:  part, owned – pieces already bought; out: card element with the − qty + buttons
  function partCard(part, owned) {
    const qty = cart.get(part.id) ?? 0;
    const full = limitOf(part.type) === 1 ? qty === 1 : cartCount(part.type) >= limitOf(part.type);
    return el('article', { class: `card${qty ? ' picked' : ''}` },
      el('div', { class: 'card-top' },
        el('span', { class: 'brand', text: part.brand }),
        owned && el('span', { class: 'owned', text: t('ui.shop.owned', { n: owned }) })),
      el('h3', { text: part.name }),
      el('p', { class: 'spec', text: partSpec(part) }),
      el('div', { class: 'card-foot' },
        el('span', { class: 'price', text: money(part.price) }),
        el('div', { class: 'qty' },
          el('button', { type: 'button', disabled: !qty, 'aria-label': t('ui.shop.less', { name: part.name }), 'data-key': `less:${part.id}`, onclick: () => changeQty(part, -1) }, icon('minus')),
          el('output', { text: qty }),
          el('button', { type: 'button', disabled: full, 'aria-label': t('ui.shop.add', { name: part.name }), 'data-key': `add:${part.id}`, onclick: () => changeQty(part, 1) }, icon('plus')))));
  }

  // Fills the shop window from the catalog, the cart and ctx.game
  function renderShop() {
    const owned = new Map(); // part id -> pieces bought
    const ownedTypes = new Set();
    for (const { part } of ctx.game.inventory()) {
      owned.set(part.id, (owned.get(part.id) ?? 0) + 1);
      ownedTypes.add(part.type);
    }

    tabsEl.replaceChildren(...CATEGORIES.map(({ type }) => el('button', {
      class: 'shop-tab', type: 'button', role: 'tab', 'aria-selected': String(type === shop.tab), 'data-key': `tab:${type}`,
      onclick: () => {
        Object.assign(shop, { tab: type, brand: null });
        cardsEl.scrollTop = 0;
        wins.shop.draw();
      },
    }, el('span', { text: t(`cat.${type}`) }), cartCount(type) ? el('span', { class: 'count', text: cartCount(type) }) : ownedTypes.has(type) && icon('tick'))));

    const parts = CATALOG.filter(p => p.type === shop.tab);
    const brands = [...new Set(parts.map(p => p.brand))];
    chipsEl.hidden = brands.length < 2;
    chipsEl.replaceChildren(...[null, ...brands].map(brand => el('button', {
      class: 'chip', type: 'button', text: brand ?? t('ui.shop.all'), 'aria-pressed': String(brand === shop.brand), 'data-key': `brand:${brand}`,
      onclick: () => {
        shop.brand = brand;
        wins.shop.draw();
      },
    })));
    cardsEl.replaceChildren(...parts.filter(p => !shop.brand || p.brand === shop.brand).map(p => partCard(p, owned.get(p.id))));

    const items = cartItems();
    const pieces = items.reduce((n, item) => n + item.qty, 0);
    cartList.replaceChildren(...items.map(({ part, qty }) => el('li', {},
      el('div', {}, el('b', { text: part.name }), el('span', { text: `${qty} × ${money(part.price)}` })),
      el('button', { class: 'icon-btn', type: 'button', 'aria-label': t('ui.shop.less', { name: part.name }), 'data-key': `drop:${part.id}`, onclick: () => changeQty(part, -1) }, icon('minus')))));
    cartEl.replaceChildren(
      el('h3', {}, t('ui.shop.cart'), pieces ? el('span', { class: 'count', text: pieces }) : null),
      items.length ? cartList : el('p', { class: 'muted', text: t('ui.shop.empty') }),
      el('div', { class: 'cart-foot' },
        el('div', { class: 'cart-line total' }, el('span', { text: t('ui.shop.total') }), el('b', { text: money(cartTotal()) })),
        el('button', { class: 'btn primary', type: 'button', disabled: !items.length, text: t('ui.shop.order'), 'data-key': 'order', onclick: placeOrder }),
        el('div', { class: 'cart-line' }, el('span', { text: t('ui.shop.spent') }), el('span', { text: money(ctx.game.spent) }))));
  }

  // ============================================================
  // Tasks window: checklist of ctx.game.steps() with a progress bar
  // ============================================================
  const stepList = el('ol', { class: 'steps' });
  let shownStep = -1; // index of the step the list was last scrolled to

  // Fills the tasks window and scrolls to the first open step when it changes
  function renderTasks() {
    const steps = ctx.game.steps();
    const done = steps.filter(step => step.done).length;
    const current = steps.findIndex(step => !step.done);
    const percent = steps.length ? Math.round((done / steps.length) * 100) : 0;
    stepList.replaceChildren(...steps.map((step, i) => el('li', { class: step.done ? 'done' : i === current ? 'current' : null, 'aria-current': i === current && 'step' },
      el('span', { class: 'mark' }, step.done ? icon('tick') : String(i + 1)),
      el('span', { text: t(step.key, step.params) }))));
    wins.tasks.body.replaceChildren(
      el('div', { class: 'progress' },
        el('span', { text: t(steps.length && current === -1 ? 'ui.tasks.allDone' : 'ui.tasks.progress', { done, all: steps.length }) }),
        el('b', { text: `${percent} %` })),
      el('div', { class: 'bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': steps.length, 'aria-valuenow': done }, el('i', { style: `width: ${percent}%` })),
      stepList);
    const row = stepList.children[current];
    if (row && current !== shownStep) stepList.scrollTop = row.offsetTop - (stepList.clientHeight - row.offsetHeight) / 2;
    shownStep = current;
  }

  // ============================================================
  // Check window: result of checkBuild()
  // ============================================================
  let lastCheck = null;

  // Fills the check window from the last result
  function renderCheck() {
    const { items, passed } = lastCheck;
    const errors = items.filter(item => item.level === 'error').length;
    wins.check.body.replaceChildren(
      el('p', { class: `summary t-${passed ? 'ok' : 'error'}` }, icon(passed ? 'ok' : 'error'),
        el('span', { text: passed ? t('ui.check.pass') : t(`ui.check.fail.${pluralForm(errors)}`, { n: errors }) })),
      el('ul', { class: 'check-list' }, ...items.map(item => el('li', { class: `t-${item.level}` }, icon(item.level), el('span', { text: t(item.key, item.params) })))));
  }

  // in:  result – { items: [{ level, key, params }], passed } from checkBuild()
  function showCheck(result) {
    lastCheck = result;
    wins.check.open();
  }

  // Dock button: runs the check; shows the result itself if core returned it without showing it
  function runCheck() {
    const before = lastCheck;
    const result = ctx.actions.check();
    if (result?.items && lastCheck === before) showCheck(result);
  }

  // ============================================================
  // Grade window: letter in a score ring, verdict, points per row
  // ============================================================
  let lastGrade = null;
  let gradeAnimate = false; // the next draw counts up from 0
  let gradeFrame = 0;

  // Fills the grade window from the last report
  function renderGrade() {
    const { score, grade, rows, verdict } = lastGrade;
    const tone = { A: 'ok', B: 'info', C: 'warn', D: 'warn' }[grade[0]] ?? 'error';
    const ring = el('div', { class: 'ring' });
    ring.innerHTML = `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle class="arc" cx="60" cy="60" r="52" stroke-dasharray="${RING}"/></svg>`;
    ring.append(el('strong', { text: grade }));
    const arc = ring.querySelector('.arc');
    const number = el('b');
    const bars = [];
    const rowEls = rows.map(row => {
      const share = row.max > 0 ? Math.max(0, Math.min(1, row.points / row.max)) : 0;
      const bar = el('i', { class: `t-${share >= 0.8 ? 'ok' : share >= 0.5 ? 'warn' : 'error'}` });
      if (row.max > 0) bars.push([bar, share]);
      const [topic, ...detail] = t(row.key, row.params).split(': '); // "Topic: what was found"
      return el('li', {},
        el('span', {}, el('b', { text: topic }), detail.length ? el('small', { text: detail.join(': ') }) : null),
        el('output', { text: row.max > 0 ? `${row.points} / ${row.max}` : row.points }),
        row.max > 0 && el('div', { class: 'bar' }, bar));
    });

    // Draws ring, number and bars at k = 0..1 of their final size
    const drawAt = k => {
      arc.style.strokeDashoffset = RING * (1 - (k * score) / 100);
      number.textContent = Math.round(k * score);
      bars.forEach(([bar, share]) => (bar.style.width = `${k * share * 100}%`));
    };
    cancelAnimationFrame(gradeFrame);
    if (gradeAnimate && !reducedMotion.matches) {
      const start = performance.now();
      const tick = now => {
        const k = Math.max(0, Math.min(1, (now - start) / GRADE_MS));
        drawAt(1 - (1 - k) ** 3); // ease-out cubic
        if (k < 1) gradeFrame = requestAnimationFrame(tick);
      };
      tick(start);
    } else {
      drawAt(1);
    }
    gradeAnimate = false;

    wins.grade.body.replaceChildren(
      el('div', { class: `grade-head t-${tone}` }, ring,
        el('div', {},
          el('p', { class: 'score' }, number, ` ${t('ui.grade.score')}`),
          el('p', { class: 'verdict', text: t(verdict.key, verdict.params) }))),
      el('ul', { class: 'grade-rows' }, ...rowEls),
      el('div', { class: 'row' },
        el('button', { class: 'btn', type: 'button', text: t('ui.grade.again'), 'data-key': 'again', onclick: confirmReset }),
        el('button', { class: 'btn primary', type: 'button', text: t('ui.close'), 'data-key': 'done', onclick: () => wins.grade.close() })));
  }

  // in:  report – { score, grade, rows: [{ key, params, points, max }], verdict: { key, params } } from gradeBuild()
  function showGrade(report) {
    lastGrade = report;
    gradeAnimate = true;
    wins.grade.open();
  }

  // ============================================================
  // Dialogs over a dimmed screen: About / splash and confirm
  // ============================================================
  let modal = null;    // open dialog: { render() -> element, cancel(), back – element a keyboard user came from }
  let started = false; // the splash was closed once

  // Opens a dialog. in: render() -> dialog element, cancel() – what Escape does
  function showModal(render, cancel) {
    modal = { render, cancel, back: document.activeElement?.matches(':focus-visible') ? document.activeElement : null };
    hud.inert = true;
    overlay.hidden = false;
    drawModal();
  }

  // Draws the open dialog in the current language
  function drawModal() {
    keepFocus(overlay, () => overlay.replaceChildren(modal.render()));
    if (!overlay.contains(document.activeElement)) overlay.querySelector('[data-first]').focus();
  }

  function closeModal() {
    const { back } = modal;
    modal = null;
    overlay.hidden = true;
    overlay.replaceChildren();
    hud.inert = false;
    back?.focus();
  }

  // Closes the splash; the first time it also opens the task list
  function startGame() {
    closeModal();
    if (started) return;
    started = true;
    wins.tasks.open();
  }

  // About / splash screen: author, school, course, year and the controls
  function showAbout() {
    showModal(() => el('div', { class: 'dialog glass', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'about-title' },
      el('div', { class: 'dialog-top' }, el('p', { class: 'eyebrow', text: t('ui.about.eyebrow') }), langSwitch()),
      el('h1', { id: 'about-title', text: t('ui.title') }),
      el('p', { class: 'lead', text: t('ui.about.intro') }),
      el('dl', {}, ...['author', 'dept', 'course', 'year'].flatMap(key => [el('dt', { text: t(`ui.about.${key}`) }), el('dd', { text: t(`ui.about.${key}.v`) })])),
      el('h2', { text: t('ui.about.controls') }),
      el('ul', { class: 'controls' }, ...CONTROLS.map(key => el('li', {}, ...withKeys(t(`ui.about.c.${key}`))))),
      el('div', { class: 'row' },
        el('button', { class: 'btn primary big', type: 'button', text: t(started ? 'ui.about.continue' : 'ui.about.start'), 'data-first': true, 'data-key': 'start', onclick: startGame }))), startGame);
  }

  // Asks before the build is thrown away; "yes" resets the game and the UI state
  function confirmReset() {
    const reset = () => {
      closeModal();
      ctx.actions.reset();
      cart.clear();
      lastCheck = lastGrade = null;
      wins.check.close();
      wins.grade.close();
      refresh();
    };
    showModal(() => el('div', { class: 'dialog small glass', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'confirm-title', 'aria-describedby': 'confirm-text' },
      el('h2', { id: 'confirm-title', text: t('ui.confirm.title') }),
      el('p', { id: 'confirm-text', text: t('ui.confirm.text') }),
      el('div', { class: 'row' },
        el('button', { class: 'btn', type: 'button', text: t('ui.confirm.no'), 'data-first': true, 'data-key': 'no', onclick: closeModal }),
        el('button', { class: 'btn danger', type: 'button', text: t('ui.confirm.yes'), 'data-key': 'yes', onclick: reset }))), closeModal);
  }

  // ============================================================
  // Dock: the floating bar with the main buttons at the bottom of the screen
  // ============================================================
  let powered = false;
  let muted = false;
  let guiShown = false;
  const dockBtns = {};
  const langItem = el('div', { class: 'dock-item minor' }, langSwitch(), el('span'));
  const dock = el('nav', { class: 'dock glass', 'data-ui': true });

  // in:  id – icon name and text key, run – click handler, cls – extra class; out: dock button
  function dockButton(id, run, cls = '') {
    dockBtns[id] = el('button', { class: `dock-item ${cls}`, type: 'button', 'data-key': `dock:${id}`, onclick: run }, icon(id), el('span'));
    return dockBtns[id];
  }

  dock.append(
    dockButton('shop', () => wins.shop.toggle()),
    dockButton('tasks', () => wins.tasks.toggle()),
    dockButton('check', runCheck),
    dockButton('power', () => ctx.actions.power(), 'power'),
    el('span', { class: 'dock-sep' }),
    dockButton('camera', () => ctx.actions.toggleCamera?.(), 'minor'),
    dockButton('settings', () => {
      guiShown = !guiShown;
      ctx.gui.show(guiShown);
      if (guiShown) ctx.gui.open();
      syncLegend();
      syncDock();
    }, 'minor'),
    dockButton('sound', () => {
      muted = !muted;
      ctx.actions.setMuted?.(muted);
      syncDock();
    }, 'minor'),
    dockButton('keys', toggleLegend, 'minor'),
    langItem,
    dockButton('reset', confirmReset, 'minor'),
    dockButton('about', showAbout, 'minor'));
  hud.append(dock);

  // Sets the texts, icons and pressed states of the dock buttons
  function syncDock() {
    muted = ctx.audio?.muted ?? muted;
    const labels = { power: powered ? 'ui.dock.powerOff' : 'ui.dock.power', sound: muted ? 'ui.dock.muted' : 'ui.dock.sound' };
    const pressed = { shop: wins.shop.isOpen(), tasks: wins.tasks.isOpen(), check: wins.check.isOpen(), power: powered, settings: guiShown, sound: muted, keys: legendShown };
    for (const [id, btn] of Object.entries(dockBtns)) {
      const text = t(labels[id] ?? `ui.dock.${id}`);
      btn.lastElementChild.textContent = text;
      btn.title = text;
      if (id in pressed) btn.setAttribute('aria-pressed', String(pressed[id]));
    }
    dockBtns.sound.firstElementChild.replaceWith(icon(muted ? 'muted' : 'sound'));
    dock.setAttribute('aria-label', t('ui.dock'));
    langItem.firstElementChild.setAttribute('aria-label', t('ui.dock.lang'));
    langItem.lastElementChild.textContent = t('ui.dock.lang');
    for (const btn of langItem.querySelectorAll('button')) btn.setAttribute('aria-pressed', String(btn.lang === getLang()));
  }

  // in:  on – the PC is running (Power button shows "Turn off")
  function setPowered(on) {
    powered = on;
    syncDock();
  }

  // ============================================================
  // Redraw, keyboard, start
  // ============================================================
  let refreshQueued = false;

  // Redraws everything that shows game state (dock, shop, tasks); an open
  // check window is checked again so it never shows an outdated list
  function refresh() {
    syncDock();
    for (const id of ['shop', 'tasks']) if (wins[id].isOpen()) wins[id].draw();
    if (wins.check.isOpen() && ctx.getBuild) {
      lastCheck = checkBuild(ctx.getBuild());
      wins.check.draw();
    }
  }

  // Game events redraw the UI once per frame, however many arrive
  for (const name of REFRESH_EVENTS) {
    ctx.on(name, () => {
      if (refreshQueued) return;
      refreshQueued = true;
      requestAnimationFrame(() => {
        refreshQueued = false;
        refresh();
      });
    });
  }

  onLangChange(() => {
    syncDock();
    syncLegend();
    Object.values(wins).forEach(win => win.isOpen() && win.draw());
    if (modal) drawModal();
  });

  // H shows / hides the legend. Escape closes the dialog, else the top window
  // (not while a part or cable is held: core puts that back first)
  window.addEventListener('keydown', e => {
    const typing = e.ctrlKey || e.altKey || e.metaKey || e.target.closest?.('input, select, textarea');
    if (e.code === 'KeyH' && !modal && !typing) return toggleLegend();
    if (e.key !== 'Escape') return;
    if (modal) return modal.cancel();
    if (ctx.mode === 'carry' || ctx.mode === 'cable') return;
    Object.values(wins).filter(win => win.isOpen()).sort((a, b) => b.order() - a.order())[0]?.close();
  });

  // A mouse click must not leave the focus on a button: Space / Enter belong to the 3D view then
  hud.addEventListener('click', e => {
    if (e.detail && hud.contains(document.activeElement)) document.activeElement.blur();
  });

  ctx.gui.domElement.dataset.ui = '';
  ctx.gui.show(false);
  syncDock();
  setInterval(syncLegend, LEGEND_MS);
  showAbout();

  return { toast, setHint, showCheck, showGrade, setPowered, refresh, showTooltip };
}
