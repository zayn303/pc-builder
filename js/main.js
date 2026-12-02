/*
 * PC Builder 3D – main.js
 * Core of the game: scene, the shared context (ctx) every module gets,
 * levels with a budget, slots, the tablet that opens the shop, order →
 * delivery box → unpacking, carrying parts by pointer, installing (only
 * what physically fits) and removing them, returning parts to the shop,
 * the power button on the case, build check and grade.
 * Windows and toasts live in ui.js, the manual steps (tools, screws,
 * lever, paste, cables, PSU switch) in steps.js, the picture on the
 * monitor in screen.js.
 * Author:  Andrii Kolomiiets
 * Version: 3.5, 2026-12-03
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GUI } from 'three/addons/libs/lil-gui.module.min.js';
import { addMessages, t, getLang, onLangChange } from './i18n.js';
import { cableProblem, checkBuild, fitProblem, gradeBuild } from './parts.js';
import { LEVELS, bestScore } from './levels.js';
import { makeCase, makeDeliveryBox, makeDesk, makeMonitor, makePart, makeSideTable, makeTablet } from './models.js';
import { initAudio } from './audio.js';
import { initUI } from './ui.js';
import { ROOM, initEnvironment } from './environment.js';
import { initLighting } from './lighting.js';
import { initCamera } from './camera.js';
import { initSteps } from './steps.js';
import { initInteraction } from './interaction.js';
import { initViews } from './views.js';
import { initScreen } from './screen.js';

// ============================================================
// Texts
// ============================================================
addMessages({
  en: {
    'core.settings': 'Scene settings',
    'core.tip.tablet': 'Tablet · click to open the shop',
    'core.tip.powerOn': 'Power on',
    'core.tip.powerOff': 'Power off',
    'core.tip.box': 'Delivery box · click to unpack',
    'core.tip.table': '{name} · click to pick up',
    'core.tip.installed': '{name} · click to take out',
    'core.tip.screwed': '{name} · screwed in',
    'core.hint.carry': 'Click a green slot to install the part (red: it does not fit there) · click the side table to put it down · Esc puts it back',
    'core.hint.done': 'The PC is running. Well done!',
    'core.toast.powerOffFirst': 'Turn the PC off before changing parts.',
    'core.toast.needBoard': 'Install the motherboard first. This part goes onto it.',
    'core.toast.needCpu': 'Install the processor first. The cooler sits on top of it.',
    'core.toast.noSlot': 'There is no free slot for this part. Take the installed one out first.',
    'core.toast.removeFirst': 'Take out the {top} first. It is mounted on the {base}.',
    'core.toast.bootFail': 'The PC does not start: {reason}',
    'core.toast.booted': 'The PC starts. Look at the monitor.',
    'core.toast.off': 'PC turned off.',
    'core.toast.reset': 'Everything is cleared. Start with a new order.',
    'core.toast.level': '{name}: you have {budget} for the whole build.',
    'core.toast.restart': '{name} starts again with the full budget of {budget}.',
    'core.toast.overBudget': 'This order costs {total}, but only {left} of your {budget} budget is left.',
    'core.toast.returned': '{name} returned: {sum} is back in your budget.',
    'core.toast.returnBoxed': '{name} is still in the delivery box. Unpack the box first.',
    'core.toast.returnInstalled': '{name} is installed. Take it out of the case first, then return it.',
    'core.toast.returnBusy': 'Not now: put down what you are holding or wait until the parts have landed.',
    'core.step.order': 'Click the tablet on the side table and order the parts. Budget: {budget}.',
    'core.step.unbox': 'Click the delivery box on the side table to unpack it.',
    'core.step.board': 'Pick up the motherboard and put it into the case.',
    'core.step.boardScrews': 'Pick up the screwdriver and fasten the motherboard with screws ({n}/{of}).',
    'core.step.leverOpen': 'Open the lever of the CPU socket.',
    'core.step.cpu': 'Place the processor into the socket.',
    'core.step.leverLock': 'Close the lever to lock the processor.',
    'core.step.paste': 'Pick up the thermal paste and put some on the processor.',
    'core.step.cooler': 'Mount the cooler on the processor.',
    'core.step.coolerScrews': 'Tighten the cooler screws ({n}/{of}).',
    'core.step.ram': 'Insert the memory. Two sticks belong in slots A2 and B2.',
    'core.step.ssd': 'Insert the SSD into the M.2 slot.',
    'core.step.ssdScrew': 'Fasten the SSD with its screw ({n}/{of}).',
    'core.step.gpu': 'Insert the graphics card into the PCIe slot.',
    'core.step.gpuScrews': 'Screw the graphics card to the case ({n}/{of}).',
    'core.step.psu': 'Place the power supply into its bay.',
    'core.step.psuScrews': 'Screw the power supply to the case ({n}/{of}).',
    'core.step.cableMain': 'Plug the 24-pin cable from the power supply into the motherboard.',
    'core.step.cableCpu': 'Plug in the 8-pin CPU power cable.',
    'core.step.cableGpu': 'Plug the power cable into the graphics card.',
    'core.step.cableWall': 'Connect the mains cable from the power strip to the power supply.',
    'core.step.switch': 'Flip the switch on the power supply to I.',
    'core.step.power': 'Press the power button on the case.',
  },
  sk: {
    'core.settings': 'Nastavenia scény',
    'core.tip.tablet': 'Tablet · kliknutím otvoríte obchod',
    'core.tip.powerOn': 'Zapnúť počítač',
    'core.tip.powerOff': 'Vypnúť počítač',
    'core.tip.box': 'Balík · kliknutím ho rozbalíte',
    'core.tip.table': '{name} · kliknutím zdvihnete',
    'core.tip.installed': '{name} · kliknutím vyberiete',
    'core.tip.screwed': '{name} · priskrutkované',
    'core.hint.carry': 'Kliknutím na zelený slot diel vložíte (červený: diel tam nepasuje) · kliknutím na bočný stolík ho odložíte · Esc ho vráti späť',
    'core.hint.done': 'Počítač beží. Výborne!',
    'core.toast.powerOffFirst': 'Pred výmenou dielov počítač vypnite.',
    'core.toast.needBoard': 'Najprv vložte základnú dosku. Tento diel patrí na ňu.',
    'core.toast.needCpu': 'Najprv vložte procesor. Chladič sedí na ňom.',
    'core.toast.noSlot': 'Pre tento diel nie je voľný slot. Najprv vyberte ten, ktorý je vložený.',
    'core.toast.removeFirst': 'Najprv vyberte diel {top}, ktorý je osadený na dieli {base}.',
    'core.toast.bootFail': 'Počítač sa nespustí: {reason}',
    'core.toast.booted': 'Počítač štartuje. Pozrite sa na monitor.',
    'core.toast.off': 'Počítač je vypnutý.',
    'core.toast.reset': 'Všetko je odstránené. Začnite novou objednávkou.',
    'core.toast.level': '{name}: na celú zostavu máte {budget}.',
    'core.toast.restart': '{name} sa začína odznova s plným rozpočtom {budget}.',
    'core.toast.overBudget': 'Táto objednávka stojí {total}, ale z rozpočtu {budget} vám zostáva iba {left}.',
    'core.toast.returned': 'Diel {name} je vrátený: {sum} máte späť v rozpočte.',
    'core.toast.returnBoxed': 'Diel {name} je ešte v balíku. Najprv balík rozbaľte.',
    'core.toast.returnInstalled': 'Diel {name} je vložený v skrinke. Najprv ho vyberte, potom ho vráťte.',
    'core.toast.returnBusy': 'Teraz to nejde: odložte, čo držíte, alebo počkajte, kým diely dopadnú na stôl.',
    'core.step.order': 'Kliknite na tablet na bočnom stolíku a objednajte diely. Rozpočet: {budget}.',
    'core.step.unbox': 'Kliknite na balík na bočnom stolíku a rozbaľte ho.',
    'core.step.board': 'Zdvihnite základnú dosku a vložte ju do skrinky.',
    'core.step.boardScrews': 'Vezmite skrutkovač a priskrutkujte základnú dosku ({n}/{of}).',
    'core.step.leverOpen': 'Otvorte páčku pätice procesora.',
    'core.step.cpu': 'Vložte procesor do pätice.',
    'core.step.leverLock': 'Zatvorte páčku, aby procesor držal.',
    'core.step.paste': 'Vezmite teplovodivú pastu a naneste ju na procesor.',
    'core.step.cooler': 'Nasaďte chladič na procesor.',
    'core.step.coolerScrews': 'Dotiahnite skrutky chladiča ({n}/{of}).',
    'core.step.ram': 'Vložte pamäť. Dva moduly patria do slotov A2 a B2.',
    'core.step.ssd': 'Vložte SSD do slotu M.2.',
    'core.step.ssdScrew': 'Upevnite SSD skrutkou ({n}/{of}).',
    'core.step.gpu': 'Vložte grafickú kartu do slotu PCIe.',
    'core.step.gpuScrews': 'Priskrutkujte grafickú kartu ku skrinke ({n}/{of}).',
    'core.step.psu': 'Vložte zdroj na jeho miesto v skrinke.',
    'core.step.psuScrews': 'Priskrutkujte zdroj ku skrinke ({n}/{of}).',
    'core.step.cableMain': 'Zapojte 24-pinový kábel zo zdroja do základnej dosky.',
    'core.step.cableCpu': 'Zapojte 8-pinový napájací kábel procesora.',
    'core.step.cableGpu': 'Zapojte napájací kábel do grafickej karty.',
    'core.step.cableWall': 'Zapojte sieťový kábel z predlžovačky do zdroja.',
    'core.step.switch': 'Prepnite vypínač na zdroji do polohy I.',
    'core.step.power': 'Stlačte tlačidlo napájania na skrinke.',
  },
});

// ============================================================
// Scene, camera, lights
// ============================================================
const viewport = document.getElementById('viewport');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
viewport.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x15181d);

const WALL_GAP = 1.5; // the camera starts at least this far from the walls, floor and ceiling of the room
const roomBox = new THREE.Box3(
  new THREE.Vector3(ROOM.minX, ROOM.floor, ROOM.minZ).addScalar(WALL_GAP),
  new THREE.Vector3(ROOM.maxX, ROOM.ceiling, ROOM.maxZ).subScalar(WALL_GAP),
);

const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
camera.position.set(6.2, 8.8, 13.2).clamp(roomBox.min, roomBox.max);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(4.4, 0, 0.8).clamp(roomBox.min, roomBox.max); // between the case and the side table: both in view
controls.enableDamping = true;
controls.minDistance = 2; // camera.js sets the far limit
controls.maxPolarAngle = Math.PI * 0.47;
controls.update();

const hemi = new THREE.HemisphereLight(0xdde6ff, 0x2a2018, 1.1);
const sun = new THREE.DirectionalLight(0xffffff, 2.4);
sun.target.position.set(3.3, 0, 0.5); // middle of desk + side table, so the shadow map covers both
sun.position.set(7.3, 9, 5.5);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 10, bottom: -10 });
sun.shadow.camera.updateProjectionMatrix();
const fill = new THREE.DirectionalLight(0xb8c8ff, 0.6);
fill.position.set(-5, 4, -2);
scene.add(hemi, sun, sun.target, fill);

// Fits the renderer and the camera to the viewport element
function resize() {
  const { clientWidth: w, clientHeight: h } = viewport;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(viewport);

const gui = new GUI({ title: t('core.settings'), container: viewport });
gui.hide(); // the gear menu of ui.js shows it

// ============================================================
// World: desk, case with its power button, monitor, side table
// with the tablet that opens the shop
// ============================================================
const BOARD_Y = 0.12; // height of the motherboard's top surface
const TABLE = { minX: 6.6, maxX: 12.6, minZ: -4.5, maxZ: 5.5 }; // side table top (y = 0), as deep as the desk
const TABLET = { x: 8.05, z: 4.4, yaw: -0.2, tilt: 0.22 };      // front-left corner of the side table, screen leaning to the viewer
const MONITOR = { x: 1.2, z: -3.4 };                            // behind the case, a little to the right: the task window does not cover it in the start view

const monitor = makeMonitor(renderer.capabilities.getMaxAnisotropy());
monitor.group.position.set(MONITOR.x, 0, MONITOR.z);
const sideTable = makeSideTable(TABLE.maxX - TABLE.minX, TABLE.maxZ - TABLE.minZ);
sideTable.position.set((TABLE.minX + TABLE.maxX) / 2, 0, (TABLE.minZ + TABLE.maxZ) / 2);
const pcCase = makeCase();
const { powerButton, powerLed } = pcCase.userData;
const tablet = makeTabletStand();
scene.add(makeDesk(), pcCase, monitor.group, sideTable, tablet);

// The tablet propped up on a small foot, its lower edge on the side table
// out: Group at the tablet's place; userData.screen = material of its screen (MeshBasicMaterial)
function makeTabletStand() {
  const stand = new THREE.Group();
  const device = makeTablet();
  const { z: depth, x: width } = new THREE.Box3().setFromObject(device).getSize(new THREE.Vector3());
  const rise = Math.sin(TABLET.tilt) * depth; // height of the far edge
  device.rotation.x = TABLET.tilt;
  device.position.y = rise / 2;
  const foot = new THREE.Mesh(new THREE.BoxGeometry(width * 0.5, rise * 0.8, 0.06), new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.6 }));
  foot.position.set(0, rise * 0.4, -0.3 * depth * Math.cos(TABLET.tilt));
  foot.castShadow = true;
  stand.add(device, foot);
  stand.position.set(TABLET.x, 0, TABLET.z);
  stand.rotation.y = TABLET.yaw;
  stand.userData.screen = device.userData.screen.material;
  return stand;
}

const outlines = new THREE.Group(); // red boxes around parts the check found wrong
scene.add(outlines);

// ============================================================
// Events between modules: ctx.on(name, fn) / ctx.emit(name, ...args)
//   update(dt, time) · ordered(items) · installed(slot) · removed(slot)
//   buildChanged() the build, its flags or what was paid for it changed (a returned part too)
//   power(on) · reset() · hover(object | null)
//   graded(report) the running build got its grade, or the best possible result was added to it
//   level(level | null) a level was entered or restarted / the start menu is back
// ============================================================
const listeners = {};

// Subscribes to an event. in: name – event name, fn – handler
function on(name, fn) {
  (listeners[name] ??= []).push(fn);
}

// Calls every handler of an event. in: name – event name, args – passed on
function emit(name, ...args) {
  (listeners[name] ?? []).forEach(fn => fn(...args));
}

// ============================================================
// Slots: the places where parts go. Everything but the PSU sits
// on the board; the cooler also needs the processor under it.
// ============================================================
const SLOT_DEFS = [
  { id: 'board', type: 'board', x: 0, y: 0.08, z: 0, w: 2.44, d: 3.05 },
  { id: 'cpu', type: 'cpu', x: -0.2, y: BOARD_Y + 0.02, z: -0.6, w: 0.5, d: 0.5, requires: 'board' },
  { id: 'cooler', type: 'cooler', x: -0.2, y: BOARD_Y + 0.07, z: -0.6, w: 0.56, d: 0.56, requires: 'board', onTopOf: 'cpu' },
  { id: 'ram-a1', type: 'ram', x: 0.5, y: BOARD_Y + 0.02, z: -0.6, w: 0.08, d: 1.35, requires: 'board' },
  { id: 'ram-a2', type: 'ram', x: 0.62, y: BOARD_Y + 0.02, z: -0.6, w: 0.08, d: 1.35, requires: 'board' },
  { id: 'ram-b1', type: 'ram', x: 0.74, y: BOARD_Y + 0.02, z: -0.6, w: 0.08, d: 1.35, requires: 'board' },
  { id: 'ram-b2', type: 'ram', x: 0.86, y: BOARD_Y + 0.02, z: -0.6, w: 0.08, d: 1.35, requires: 'board' },
  { id: 'ssd', type: 'ssd', x: -0.35, y: BOARD_Y + 0.01, z: 0.15, w: 0.8, d: 0.22, requires: 'board' },
  { id: 'gpu', type: 'gpu', x: -0.55, y: BOARD_Y + 0.02, z: 0.55, w: 0.9, d: 0.08, requires: 'board' },
  { id: 'psu', type: 'psu', x: -0.6, y: 0.04, z: 2.5, w: 1.5, d: 1.4 },
];
const SCREWS = { board: 6, cooler: 4, ssd: 1, gpu: 2, psu: 4 }; // screws per part type until steps.js writes flags.screwsNeeded
const MARKER_IDLE = 0.3;   // opacity of a marker the carried part may go to
const MARKER_SNAP = 0.85;  // opacity of the marker the part has snapped to
const MARKER_FITS = 0x4ade80;   // green: the carried part fits this slot
const MARKER_MISFIT = 0xef4444; // red: it physically does not

const slots = SLOT_DEFS.map(({ x, y, z, ...def }) => {
  const marker = new THREE.Mesh(
    new THREE.BoxGeometry(def.w, 0.03, def.d),
    new THREE.MeshBasicMaterial({ color: MARKER_FITS, transparent: true, opacity: MARKER_IDLE, depthWrite: false }),
  );
  marker.position.set(x, y + 0.02, z);
  marker.visible = false;
  scene.add(marker);
  return { ...def, pos: new THREE.Vector3(x, y, z), part: null, mesh: null, flags: {}, marker };
});

// out: slot with the given id
function slotById(id) {
  return slots.find(s => s.id === id);
}

// out: ids of the slots that must be filled before this one
function needs(slot) {
  return [slot.requires, slot.onTopOf].filter(Boolean);
}

// out: true when the slot is empty and everything under it is installed
function slotFree(slot) {
  return !slot.part && needs(slot).every(id => slotById(id).part);
}

// Shows the markers of the free slots of a part's type: green where the part
// fits, red where it physically does not (parts.js fitProblem); no part hides all
// in:  part – the carried part or undefined
function showMarkers(part) {
  const build = part && getBuild();
  for (const s of slots) {
    s.marker.visible = s.type === part?.type && slotFree(s);
    if (s.marker.visible) s.marker.material.color.setHex(fitProblem(part, s, build) ? MARKER_MISFIT : MARKER_FITS);
  }
}

// ============================================================
// Game state
// ============================================================
const items = [];                           // unpacked parts: { id, part, mesh, clickable, rest, fp, where, home, slot }
const delivery = { queue: [], box: null };  // orders on their way, each a list of pieces { id, part }; box: { group, setOpen, parts (pieces, until unpacked), clickable }
const clock = { start: null, frozenAt: null }; // build timer (ms): runs from the first order, stands still while powered
let level = null;     // level being played (entry of LEVELS), null while the start menu is shown
let ceiling = null;   // best result reachable in that level: { score, grade, parts }, null until levels.js has found it
let graded = null;    // report of the last grade window of this level
let spent = 0;        // EUR of everything bought and not returned, parts that turned out not to fit included
let serial = 0;       // number of the last bought piece: every piece gets its own as id
let powered = false;
let carry = null;     // { item, target: slot | null, pos: Vector3, dip } while a part is in the hand

// out: name of a part as shown to the player, e.g. "AMD Ryzen 5 5600"
function fullName(part) {
  return `${part.brand} ${part.name}`;
}

// out: amount in euro, written the way the current language does it
function money(eur) {
  return new Intl.NumberFormat(getLang() === 'sk' ? 'sk-SK' : 'en-IE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(eur);
}

// out: seconds of building since the first order
function buildSeconds() {
  return clock.start === null ? 0 : Math.round(((clock.frozenAt ?? performance.now()) - clock.start) / 1000);
}

// out: every bought piece and where it is: [{ id, part, where: 'box' | 'table' | 'hand' | 'installed' }];
//      id – number of the piece (returnPart takes it), 'box' – ordered and not unpacked yet
function inventory() {
  const boxed = [...delivery.queue.flat(), ...(delivery.box?.parts ?? [])];
  return [...items.map(({ id, part, where }) => ({ id, part, where })), ...boxed.map(piece => ({ ...piece, where: 'box' }))];
}

// ============================================================
// Build description and task list
// ============================================================
// out: the build as parts.js reads it (see checkBuild / gradeBuild)
function getBuild() {
  const fastened = id => {
    const { part, flags, type } = slotById(id);
    return part ? { part, screws: flags.screws ?? 0, screwsNeeded: flags.screwsNeeded ?? SCREWS[type] } : null;
  };
  const cpu = slotById('cpu');
  const psu = fastened('psu');
  return {
    board: fastened('board'),
    cpu: cpu.part ? { part: cpu.part, locked: !!cpu.flags.locked, paste: !!cpu.flags.paste } : null,
    cooler: fastened('cooler'),
    ram: slots.filter(s => s.type === 'ram' && s.part).map(s => ({ part: s.part, slot: s.id.slice(4).toUpperCase() })),
    ssd: fastened('ssd'),
    gpu: fastened('gpu'),
    psu: psu && { ...psu, switchOn: !!slotById('psu').flags.switchOn },
    cables: { ...ctx.cables },
    spent,
    seconds: buildSeconds(),
  };
}

// The task list for the UI, in building order. SSD and graphics card are
// optional: once something was ordered they are listed only if bought;
// the graphics power cable only for a card with a power socket. That step
// is blocked while the power supply has no plug for the card: it cannot be
// done, so the hint moves on (the check at power-on names the problem).
// out: [{ key, params, done, blocked? }]
function steps() {
  const b = getBuild();
  const ordered = clock.start !== null;
  const owned = new Set(inventory().map(entry => entry.part.type));
  const step = (name, done, params = {}) => ({ key: `core.step.${name}`, params, done: !!done });
  const screws = (name, type) => step(name, b[type] && b[type].screws >= b[type].screwsNeeded,
    { n: b[type]?.screws ?? 0, of: b[type]?.screwsNeeded ?? SCREWS[type] });
  const optional = (type, list) => (!ordered || owned.has(type) ? list : []);
  return [
    step('order', ordered, { budget: money(level?.budget ?? 0) }),
    step('unbox', ordered && !delivery.queue.length && !delivery.box?.parts.length),
    step('board', b.board),
    screws('boardScrews', 'board'),
    step('leverOpen', b.cpu || slotById('board').flags.leverOpen),
    step('cpu', b.cpu),
    step('leverLock', b.cpu?.locked),
    step('paste', b.cpu?.paste),
    step('cooler', b.cooler),
    screws('coolerScrews', 'cooler'),
    step('ram', b.ram.length),
    ...optional('ssd', [step('ssd', b.ssd), screws('ssdScrew', 'ssd')]),
    ...optional('gpu', [step('gpu', b.gpu), screws('gpuScrews', 'gpu')]),
    step('psu', b.psu),
    screws('psuScrews', 'psu'),
    step('cableMain', b.cables.main),
    step('cableCpu', b.cables.cpu),
    ...(b.gpu && b.gpu.part.conn !== 'none' ? [{ ...step('cableGpu', b.cables.gpu), blocked: !!cableProblem('gpu', b) }] : []),
    step('cableWall', b.cables.wall),
    step('switch', b.psu?.switchOn),
    step('power', powered),
  ];
}

// Shows the next thing to do in the hint line ("3/22 text": ui.js turns the
// leading counter into a badge; no hint without a level) and redraws the UI
function refreshUI() {
  const list = steps();
  const next = list.findIndex(s => !s.done && !s.blocked);
  const hint = carry ? t('core.hint.carry') : next === -1 ? t('core.hint.done') : `${next + 1}/${list.length} ${t(list[next].key, list[next].params)}`;
  ctx.ui.setHint(level ? hint : null); // nothing to do while the start menu is shown
  ctx.ui.refresh();
}

// Changes the interaction mode. in: mode – 'idle' | 'carry' | 'cable' | 'tool' | 'busy'
function setMode(mode) {
  ctx.mode = mode;
  dropHover();
  refreshUI();
}

// Warning toast with the error sound. in: key – message key, params – its values
function warn(key, params) {
  ctx.ui.toast(t(key, params), 'warn');
  ctx.audio.play('error');
}

// ============================================================
// Small helpers: timed animations, disposal, ghost look
// ============================================================
const tweens = []; // { t, duration, fn, done }

// Calls fn(k) every frame with k going 0 → 1, then done()
// in:  duration – seconds, fn – (k) => void, done – optional callback
function tween(duration, fn, done) {
  tweens.push({ t: 0, duration, fn, done });
}

// Calls fn after a delay in game time. in: seconds, fn
function after(seconds, fn) {
  tween(seconds, () => {}, fn);
}

// Steps every running tween. in: dt – frame time in seconds
function updateTweens(dt) {
  for (const tw of [...tweens]) {
    tw.t = Math.min(1, tw.t + dt / tw.duration);
    tw.fn(tw.t);
    if (tw.t < 1) continue;
    tweens.splice(tweens.indexOf(tw), 1);
    tw.done?.();
  }
}

// Frees the geometries, materials and textures of an object tree
// in:  obj – Object3D already taken out of the scene
function disposeObject(obj) {
  obj.traverse(o => {
    o.geometry?.dispose();
    // stdMaterial: the original kept by lighting.js while another model is shown
    for (const m of new Set([o.material, o.userData.stdMaterial].flat().filter(Boolean))) {
      Object.values(m).forEach(value => value?.isTexture && value.dispose());
      m.dispose();
    }
  });
}

// Makes a part slightly see-through while it is carried, or solid again
// in:  mesh – part root, on – bool
function setGhost(mesh, on) {
  mesh.traverse(o => {
    for (const m of [o.material ?? []].flat()) {
      if (on) {
        m.userData.solid ??= { transparent: m.transparent, opacity: m.opacity };
        m.transparent = true;
        m.opacity = m.userData.solid.opacity * 0.75;
      } else if (m.userData.solid) {
        Object.assign(m, m.userData.solid);
        delete m.userData.solid;
      }
    }
  });
}

// ============================================================
// Side table layout: every part lying there owns a rectangle
// (its footprint at its home spot); new parts get the first free
// place of a row-by-row scan, so the table stays a tidy grid.
// ============================================================
const BOX_SPOT = new THREE.Vector3(9.6, 0, -3.1);                     // the delivery box lands at the far end
const PARTS_ZONE = { minX: 6.75, maxX: 12.45, minZ: -1.7, maxZ: 5.35 }; // the rest of the table is for parts,
const TABLET_RECT = rectOf(tablet);                                    // except where the tablet stands
const GAP = 0.15;        // free space kept around a part
const SCAN_STEP = 0.1;   // grid of candidate places
const UPRIGHT = new THREE.Quaternion();
const REST_POSE = {      // how a part lies on the table (installed parts are upright)
  gpu: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), // fans up
  ram: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)),  // label up
};

// out: overlapping area of two rectangles { minX, maxX, minZ, maxZ }
function overlap(a, b) {
  const w = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
  const d = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
  return w > 0 && d > 0 ? w * d : 0;
}

// out: rectangle { minX, maxX, minZ, maxZ } an object covers on the table
function rectOf(object) {
  const { min, max } = new THREE.Box3().setFromObject(object);
  return { minX: min.x, maxX: max.x, minZ: min.z, maxZ: max.z };
}

// out: rectangle a part with footprint fp covers when its origin is at pos
function rectAt(fp, pos) {
  return { minX: pos.x + fp.minX, maxX: pos.x + fp.maxX, minZ: pos.z + fp.minZ, maxZ: pos.z + fp.maxZ };
}

// Finds a place on the side table for an item.
// in:  item – needs item.fp; near – optional Vector3, the place is taken as close to it as possible
// out: Vector3 for the part's origin; free of other parts if the table has room, else the least crowded place
function findSpot(item, near) {
  const { fp } = item;
  const [w, d] = [fp.maxX - fp.minX, fp.maxZ - fp.minZ];
  const taken = [TABLET_RECT, ...items.filter(other => other !== item && other.home).map(other => rectAt(other.fp, other.home))];
  const originAt = (x, z) => new THREE.Vector3(x - fp.minX, -fp.minY, z - fp.minZ); // (x, z): rectangle corner
  let best = { x: PARTS_ZONE.minX, z: PARTS_ZONE.minZ };
  let bestCost = Infinity;
  for (let z = PARTS_ZONE.minZ; z + d <= PARTS_ZONE.maxZ; z += SCAN_STEP) {
    for (let x = PARTS_ZONE.minX; x + w <= PARTS_ZONE.maxX; x += SCAN_STEP) {
      const rect = { minX: x - GAP, maxX: x + w + GAP, minZ: z - GAP, maxZ: z + d + GAP };
      const crowded = taken.reduce((sum, other) => sum + overlap(rect, other), 0);
      const cost = crowded * 1000 + (near ? Math.hypot(x + w / 2 - near.x, z + d / 2 - near.z) : 0);
      if (cost === 0) return originAt(x, z); // without `near`: the first free place of the scan wins
      if (cost >= bestCost) continue;
      best = { x, z };
      bestCost = cost;
    }
  }
  return originAt(best.x, best.z);
}

// ============================================================
// Order → delivery box → unpacking
// ============================================================
const SCREEN_DIM = 0.55;     // darkest point of the tablet screen's pulse (1 = full brightness)
const DROP_HEIGHT = 7;       // the box falls from here onto the side table
const DELIVERY_DELAY = 0.7;  // seconds between paying and the box arriving
const FLAPS_TIME = 0.5;      // seconds the flaps take to open
const UNPACK_GAP = 0.2;      // seconds between two parts leaving the box

// Gives an item the 3D model of its part and registers it as clickable:
// on the table a click picks it up, in a slot a click takes it out.
// in:  item, at – Vector3 position, pose – Quaternion rotation
function addMesh(item, at, pose) {
  const mesh = makePart(item.part);
  mesh.userData.part = item.part; // marks part roots for the hover effect
  mesh.position.copy(at);
  mesh.quaternion.copy(pose);
  scene.add(mesh);
  item.mesh = mesh;
  item.clickable = clickables.add({
    object: mesh,
    tooltip: () => t(!item.slot ? 'core.tip.table' : item.slot.flags.screws > 0 ? 'core.tip.screwed' : 'core.tip.installed', { name: fullName(item.part) }),
    onClick: () => (item.slot ? takeOut(item.slot) : pickUp(item)),
  });
}

// Takes the 3D model of an item out of the scene and frees it
// in:  item
function dropMesh(item) {
  item.clickable.remove();
  scene.remove(item.mesh);
  disposeObject(item.mesh);
}

// Makes the item of a bought piece, still hidden, lying as it will on the table.
// in:  piece – { id, part (catalog entry) }, at – Vector3 where the model starts
// out: item { id, part, mesh, clickable, rest, fp, where, home, slot }
function makeItem(piece, at) {
  const item = { ...piece, rest: REST_POSE[piece.part.type] ?? UPRIGHT, where: 'table', home: null, slot: null };
  addMesh(item, at, item.rest);
  item.mesh.visible = false;
  const box = new THREE.Box3().setFromObject(item.mesh); // footprint on the table, relative to the part's origin
  item.fp = { minX: box.min.x - at.x, maxX: box.max.x - at.x, minZ: box.min.z - at.z, maxZ: box.max.z - at.z, minY: box.min.y - at.y };
  return item;
}

// Every frame: the tablet's screen pulses softly while nothing is ordered: from the start
// of a level until its first order, and again after everything was returned
// in:  time – game time (seconds)
function updateTablet(time) {
  const calling = level && clock.start === null;
  tablet.userData.screen.color.setScalar(calling ? THREE.MathUtils.mapLinear(Math.sin(time * 3), -1, 1, SCREEN_DIM, 1) : 1);
}

// actions.order: pays for the parts and sends a box with them, unless they
// cost more than what is left of the level's budget
// in:  order – [{ part, qty }]
// out: true when the order was taken
function orderParts(order) {
  const parts = order.flatMap(({ part, qty }) => Array(qty).fill(part));
  const total = parts.reduce((sum, part) => sum + part.price, 0);
  if (!level || !parts.length) return false;
  if (total > level.budget - spent) {
    ctx.audio.play('error');
    ctx.ui.toast(t('core.toast.overBudget', { total: money(total), left: money(level.budget - spent), budget: money(level.budget) }), 'error');
    return false;
  }
  spent += total;
  clock.start ??= performance.now();
  delivery.queue.push(parts.map(part => ({ id: ++serial, part })));
  ctx.audio.play('cash');
  emit('ordered', order);
  refreshUI();
  after(DELIVERY_DELAY, deliverNext);
  return true;
}

// Drops the box of the next waiting order onto the side table (one box at a time)
function deliverNext() {
  if (delivery.box || !delivery.queue.length) return;
  const box = makeDeliveryBox();
  const { group } = box;
  group.position.copy(BOX_SPOT).setY(DROP_HEIGHT);
  scene.add(group);
  delivery.box = { ...box, parts: delivery.queue.shift(), clickable: null };
  tween(0.5, k => (group.position.y = DROP_HEIGHT * (1 - k * k)), () => {
    ctx.audio.play('thud');
    tween(0.3, k => (group.position.y = 0.25 * Math.sin(Math.PI * k)), () => {
      group.position.y = 0;
      delivery.box.clickable = clickables.add({ object: group, tooltip: () => t('core.tip.box'), onClick: openBox });
    });
  });
}

// Click on the box: the flaps open, then the parts fly out one after
// another (largest first) to their places on the table
function openBox() {
  const box = delivery.box;
  box.clickable.remove();
  setMode('busy');
  ctx.audio.play('click');
  const inside = box.group.position.clone().setY(0.9);
  const area = ({ fp }) => (fp.maxX - fp.minX) * (fp.maxZ - fp.minZ);
  const fresh = box.parts.map(piece => makeItem(piece, inside)).sort((a, b) => area(b) - area(a));
  box.parts = []; // they are items now
  for (const item of fresh) {
    item.home = findSpot(item);
    items.push(item);
  }
  emit('buildChanged'); // new models in the scene (lighting.js gives them the current material look)
  let landed = 0;
  const launch = item => {
    item.mesh.visible = true;
    ctx.audio.play('whoosh');
    tween(0.45, k => item.mesh.scale.setScalar(0.15 + 0.85 * k)); // grows out of the box
    ctx.animateInstall(item.mesh, item.home, () => ++landed === fresh.length && removeBox(), item.rest);
  };
  tween(FLAPS_TIME, k => box.setOpen(1 - (1 - k) ** 2));
  fresh.forEach((item, i) => after(FLAPS_TIME + i * UNPACK_GAP, () => launch(item)));
}

// The empty box shrinks away; the next order may arrive then
function removeBox() {
  const { group } = delivery.box;
  setMode('idle');
  tween(0.4, k => group.scale.setScalar(Math.max(1 - k, 0.001)), () => {
    scene.remove(group);
    disposeObject(group);
    delivery.box = null;
    refreshUI();
    deliverNext();
  });
}

// ============================================================
// Carry: pick up, move with the pointer, install, put down, take out
// ============================================================
const CARRY_Y = 0.9;     // height the carried part floats at (above the case walls)
const SNAP_LIFT = 0.5;   // height above a slot the part snaps to
const SNAP_REACH = 0.25; // how far outside a slot marker the pointer still snaps
const BUMP_TIME = 0.45;  // seconds a part that does not fit bounces over its slot
const BUMP_DEPTH = 0.7;  // scale of that bounce (the first dip is about half of it)
const WALL_REACH = 0.8;   // a carried part stays this far from the walls of the room
const CARRY_AREA = {     // the part stays over desk and side table
  minX: Math.max(-6.5, ROOM.minX + WALL_REACH), maxX: Math.min(13, ROOM.maxX - WALL_REACH),
  minZ: Math.max(-5, ROOM.minZ + WALL_REACH), maxZ: Math.min(6, ROOM.maxZ - WALL_REACH),
};
const CLICKS_IN = new Set(['ram', 'ssd', 'gpu']); // these latch in their slot, the others are laid down
const UP = new THREE.Vector3(0, 1, 0);
const levelPlane = new THREE.Plane(UP, 0); // horizontal plane, moved to the height needed
const carryGoal = new THREE.Vector3();     // where the carried part is heading
const planeHit = new THREE.Vector3();
let lastMove = null;                       // latest pointermove event

// Point where a ray meets the horizontal plane at height y
// in:  ray – THREE.Ray, y – height, target – Vector3 to write to
// out: target, or null when the ray runs away from the plane
function hitLevel(ray, y, target) {
  levelPlane.constant = -y;
  return ray.intersectPlane(levelPlane, target);
}

// Takes a part into the hand. in: item – a part on the table or just taken out of a slot
function pickUp(item) {
  const { part, mesh } = item;
  carry = { item, target: null, pos: mesh.position.clone(), dip: 0 }; // dip: height offset of the "does not fit" bounce
  item.where = 'hand';
  carryGoal.copy(mesh.position).setY(CARRY_Y);
  setGhost(mesh, true);
  showMarkers(part);
  ctx.audio.play('pickup');
  setMode('carry');
  if (slots.some(s => s.marker.visible)) return;
  // nowhere to put it right now: say why
  const own = slots.filter(s => s.type === part.type);
  const missing = own.flatMap(needs).find(id => !slotById(id).part);
  ctx.ui.toast(t(missing === 'board' ? 'core.toast.needBoard' : missing === 'cpu' ? 'core.toast.needCpu' : 'core.toast.noSlot'), 'info');
}

// Ends carrying: the part is solid again, the slot markers go (the caller decides where the part flies)
function letGo() {
  setGhost(carry.item.mesh, false);
  showMarkers();
  carry = null;
}

// The free slot of the carried part's type the pointer is over (the nearest, if several)
// in:  ray – pointer ray
// out: slot or null
function snapTarget(ray) {
  let best = null;
  let bestDist = Infinity;
  for (const s of slots) {
    if (!s.marker.visible || !hitLevel(ray, s.pos.y, planeHit)) continue;
    const [dx, dz] = [Math.abs(planeHit.x - s.pos.x), Math.abs(planeHit.z - s.pos.z)];
    if (dx > s.w / 2 + SNAP_REACH || dz > s.d / 2 + SNAP_REACH || dx + dz >= bestDist) continue;
    best = s;
    bestDist = dx + dz;
  }
  return best;
}

// Every frame while carrying: the part follows the pointer on a plane above
// the desk (smoothed) or snaps above the slot the pointer is over.
// Recomputed from the latest pointer position, so it also follows camera moves.
// in:  dt – frame time in seconds
function updateCarry(dt) {
  if (!carry) return;
  const { mesh } = carry.item;
  const ray = lastMove && ctx.pointerRay(lastMove);
  if (ray) {
    carry.target = snapTarget(ray);
    if (carry.target) {
      carryGoal.copy(carry.target.pos).y += SNAP_LIFT;
    } else if (hitLevel(ray, CARRY_Y, planeHit)) {
      carryGoal.set(
        THREE.MathUtils.clamp(planeHit.x, CARRY_AREA.minX, CARRY_AREA.maxX), CARRY_Y,
        THREE.MathUtils.clamp(planeHit.z, CARRY_AREA.minZ, CARRY_AREA.maxZ),
      );
    }
  }
  const k = 1 - Math.exp(-16 * dt);
  mesh.position.copy(carry.pos.lerp(carryGoal, k)).y += carry.dip;
  mesh.quaternion.slerp(UPRIGHT, k);
  for (const s of slots) s.marker.material.opacity = s === carry.target ? MARKER_SNAP : MARKER_IDLE;
}

// Click while carrying: install into the snapped slot, or put the part down
// where the side table was clicked.
// in:  event – the click's pointer event
// out: true when the click was used
function carryClick(event) {
  const { item, target } = carry;
  if (target) {
    install(item, target);
    return true;
  }
  const ray = ctx.pointerRay(event);
  const spot = ray && hitLevel(ray, 0, planeHit);
  const onTable = spot && spot.x > TABLE.minX && spot.x < TABLE.maxX && spot.z > TABLE.minZ && spot.z < TABLE.maxZ;
  if (onTable) putOnTable(item, spot);
  return !!onTable;
}

// The carried part does not go into the slot it was clicked on: it dips
// towards the slot, springs back (a decaying sine) and stays in the hand.
// in:  problem – { key, params } from fitProblem
function bumpBack(problem) {
  const held = carry;
  ctx.audio.play('error');
  ctx.ui.toast(t(problem.key, problem.params), 'error');
  tween(BUMP_TIME, k => (held.dip = -BUMP_DEPTH * Math.exp(-4 * k) * Math.sin(3 * Math.PI * k)));
}

// Puts the carried part into a slot if it physically fits and every install
// guard agrees; otherwise the reason is shown and the part stays in the hand.
// in:  item – carried item, slot – free slot of its type
function install(item, slot) {
  const misfit = fitProblem(item.part, slot, getBuild());
  if (misfit) return bumpBack(misfit);
  const refusal = ctx.guards.install.map(guard => guard(item.part, slot)).find(Boolean);
  if (refusal) return warn(refusal);
  letGo();
  setMode('busy');
  ctx.animateInstall(item.mesh, slot.pos, () => {
    Object.assign(slot, { part: item.part, mesh: item.mesh });
    Object.assign(item, { where: 'installed', slot, home: null });
    ctx.audio.play(CLICKS_IN.has(item.part.type) ? 'latch' : 'drop');
    setMode('idle');
    emit('installed', slot);
    emit('buildChanged');
  }, UPRIGHT);
}

// Flies the carried part to the side table: next to a clicked point, or
// back to the place it came from (Esc)
// in:  item – carried item, near – optional Vector3 on the table
function putOnTable(item, near) {
  letGo();
  if (near || !item.home) item.home = findSpot(item, near);
  item.where = 'table';
  setMode('busy');
  ctx.audio.play('whoosh');
  ctx.animateInstall(item.mesh, item.home, () => {
    ctx.audio.play('drop');
    setMode('idle');
  }, item.rest);
}

// Click on an installed part: takes it out into the hand, unless another
// part is mounted on it or a remove guard objects. The model is replaced by
// a fresh one, so screws, paste and whatever else the manual steps put on
// it are gone ('removed' promises listeners that the mesh is disposed).
// in:  slot – slot holding the part
function takeOut(slot) {
  const onTop = slots.find(s => s.part && needs(s).includes(slot.id));
  if (onTop) return warn('core.toast.removeFirst', { top: fullName(onTop.part), base: fullName(slot.part) });
  const refusal = ctx.guards.remove.map(guard => guard(slot)).find(Boolean);
  if (refusal) return warn(refusal);
  const item = items.find(it => it.slot === slot);
  emit('removed', slot);
  dropMesh(item);
  addMesh(item, slot.pos, UPRIGHT);
  Object.assign(slot, { part: null, mesh: null, flags: {} });
  item.slot = null;
  pickUp(item);
  emit('buildChanged');
}

// ============================================================
// Returns: a bought part goes back to the shop for its full price
// ============================================================
// actions.returnPart: takes back a part that lies on the side table. Its
// price returns to the level's budget, its model leaves the table and the
// place there is free again. Refused, with the reason in a toast: while the
// PC runs, for a part still in a delivery box or installed in the case, and
// while something is in the hand or parts are moving.
// in:  id – number of the bought piece (see inventory)
// out: true when the part was returned
function returnPart(id) {
  const piece = inventory().find(entry => entry.id === id);
  if (!piece) return false;
  const { part, where } = piece;
  const refusal = powered ? 'powerOffFirst' : where === 'box' ? 'returnBoxed' : where === 'installed' ? 'returnInstalled' : ctx.mode !== 'idle' ? 'returnBusy' : null;
  if (refusal) {
    warn(`core.toast.${refusal}`, { name: fullName(part) });
    return false;
  }
  const item = items.find(entry => entry.id === id);
  dropMesh(item);
  items.splice(items.indexOf(item), 1); // its place on the table is free with it
  spent -= part.price;
  if (!inventory().length) clock.start = null; // nothing is owned any more: the level is where it began, the build timer too
  ctx.audio.play('cash');
  ctx.ui.toast(t('core.toast.returned', { name: fullName(part), sum: money(part.price) }), 'ok');
  emit('buildChanged');
  return true;
}

// ============================================================
// Check, power, grade, reset
// ============================================================
const GRADE_DELAY = 5;    // seconds from power-on to the grade window: the monitor's start-up sequence is seen first
const BLINK_TIME = 2.5;   // seconds the LEDs blink after a failed start
const DEBUG_BLINKS = 4;   // half-periods per second of the board's red debug LED
const POWER_BLINKS = 1.6; // ... and of the slower LED ring of the power button
const PRESS_TIME = 0.18;  // seconds the power button takes to go down and come back
const PRESS_DEPTH = 0.02; // how far it goes down
const BUTTON_Y = powerButton.position.y;
const LED_WHITE = new THREE.Color(0xf4f8ff);
const LED_ICE = new THREE.Color(0x7dd3fc);
const fx = { spin: [], leds: [] }; // fan rotors and LED strips of the running PC
let gradeAt = 0;     // game time at which the grade window opens (0 = not pending)
let blinkFor = 0;    // seconds the LEDs still blink

powerLed.emissive.copy(LED_WHITE); // dark until its emissiveIntensity is raised
powerLed.emissiveIntensity = 0;

// Removes the red outlines of the last check
function clearOutlines() {
  for (const helper of [...outlines.children]) {
    outlines.remove(helper);
    helper.dispose();
  }
}

// actions.check: checks the build and outlines wrong parts in red
// out: result of checkBuild
function check() {
  const result = checkBuild(getBuild());
  clearOutlines();
  for (const id of result.bad) {
    const { mesh } = slotById(id);
    if (mesh) outlines.add(new THREE.Box3Helper(new THREE.Box3().setFromObject(mesh).expandByScalar(0.04), 0xff4d4d));
  }
  return result;
}

// Turns the PC on or off: fans, LED strips, build timer; the 'power' event starts
// or ends the picture on the monitor (screen.js)
// in:  onNow – bool
function setPower(onNow) {
  powered = onNow;
  for (const { material, emissive, intensity } of fx.leds) { // strips back to their unlit look
    material.emissive.copy(emissive);
    material.emissiveIntensity = intensity;
  }
  fx.spin = [];
  fx.leds = [];
  if (onNow) {
    for (const { mesh } of slots) {
      mesh?.traverse(o => {
        if (o.userData.spin) fx.spin.push(o);
        if (o.userData.led) fx.leds.push({ material: o.material, emissive: o.material.emissive.clone(), intensity: o.material.emissiveIntensity });
      });
    }
    clock.frozenAt = performance.now();
  } else {
    clock.start += performance.now() - clock.frozenAt; // the time it was running does not count
    clock.frozenAt = null;
    gradeAt = 0;
  }
  ctx.ui.setPowered(onNow);
  emit('power', onNow);
  refreshUI();
}

// Every frame: spinning fans, the calm white ↔ ice blue LED gradient, the
// delayed grade window, the LED ring of the power button (lit while the PC
// runs) and, after a failed start, its slow blink with the fast red blink of
// the board's debug LED.
// in:  dt – frame time, time – game time (seconds)
function updatePower(dt, time) {
  if (powered) {
    fx.spin.forEach(rotor => (rotor.rotation.y += dt * 18));
    fx.leds.forEach(({ material }, i) => {
      material.emissive.lerpColors(LED_WHITE, LED_ICE, 0.5 + 0.5 * Math.sin(time * 0.7 + i * 0.9));
      material.emissiveIntensity = 1;
    });
    if (gradeAt && time >= gradeAt) {
      gradeAt = 0;
      ctx.audio.play('ok');
      showGrade();
    }
  }
  const failing = blinkFor > 0;
  blinkFor = Math.max(0, blinkFor - dt);
  powerLed.emissiveIntensity = powered || Math.floor(blinkFor * POWER_BLINKS) % 2 ? 1 : 0;
  if (failing) slotById('board').mesh?.userData.debugLed.emissive.setHex(Math.floor(blinkFor * DEBUG_BLINKS) % 2 ? 0xff2020 : 0x000000);
}

// Grades the running build for its level and opens the grade window. A score
// above the stored one becomes the level's new best; the best result
// reachable with the budget is added when levels.js has it (see findCeiling).
function showGrade() {
  const report = gradeBuild(getBuild(), level);
  const results = progress();
  const { score, grade } = report;
  Object.assign(report, { level, isBest: score > (results[level.id]?.score ?? -1), best: ceiling });
  if (report.isBest) saveProgress({ ...results, [level.id]: { score, grade } });
  graded = report;
  dropHover(); // the window may open under the resting pointer
  ctx.ui.showGrade(report);
  emit('graded', report);
}

// actions.power: switches the PC. Off → on only if the check passes; otherwise
// the LEDs blink, the check window opens and the first error is named.
function togglePower() {
  if (powered) {
    setPower(false);
    return ctx.ui.toast(t('core.toast.off'), 'info');
  }
  const result = check();
  if (!result.passed) {
    const first = result.items.find(item => item.level === 'error');
    blinkFor = BLINK_TIME;
    ctx.audio.play('error');
    dropHover(); // the window may open under the resting pointer
    ctx.ui.showCheck(result);
    return ctx.ui.toast(t('core.toast.bootFail', { reason: t(first.key, first.params) }), 'error');
  }
  setPower(true);
  gradeAt = timer.getElapsed() + GRADE_DELAY;
  ctx.ui.toast(t('core.toast.booted'), 'ok');
}

// Click on the power button of the case: it goes down and comes back, the PC is switched
function pressPower() {
  ctx.audio.play('click');
  tween(PRESS_TIME, k => (powerButton.position.y = BUTTON_Y - PRESS_DEPTH * Math.sin(Math.PI * k)));
  togglePower();
}

// Back to an empty desk: parts, box, flags, cables, money and timer (the level stays)
function clearGame() {
  if (powered) setPower(false);
  if (carry) letGo();
  tweens.length = 0;
  powerButton.position.y = BUTTON_Y;
  for (const slot of [...slots].reverse()) { // parts on top first
    if (slot.part) emit('removed', slot);
    Object.assign(slot, { part: null, mesh: null, flags: {} });
  }
  items.forEach(dropMesh);
  items.length = 0;
  if (delivery.box) {
    delivery.box.clickable?.remove(); // a box still falling has none yet
    scene.remove(delivery.box.group);
    disposeObject(delivery.box.group);
  }
  Object.assign(delivery, { queue: [], box: null });
  Object.assign(clock, { start: null, frozenAt: null });
  Object.keys(ctx.cables).forEach(name => (ctx.cables[name] = false));
  spent = 0;
  blinkFor = 0;
  graded = null;
  setMode('idle');
  emit('reset');
  emit('buildChanged');
}

// actions.reset: clears the desk and says so
function reset() {
  clearGame();
  ctx.ui.toast(t('core.toast.reset'), 'info');
}

// ============================================================
// Levels: each one is a budget and a goal (levels.js); the best
// result per level is kept in localStorage.
// ============================================================
const PROGRESS_KEY = 'pcb-progress';

// out: best results so far, { [level id]: { score, grade } }
function progress() {
  try {
    return JSON.parse(localStorage.getItem(PROGRESS_KEY)) ?? {};
  } catch {
    return {};
  }
}

// actions.resetProgress: forgets the best results of every level
function resetProgress() {
  try {
    localStorage.removeItem(PROGRESS_KEY);
  } catch { /* private mode: nothing was kept */ }
}

// Stores the best results; a browser without storage just forgets them
// in:  results – { [level id]: { score, grade } }
function saveProgress(results) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(results));
  } catch { /* private mode: nothing to keep */ }
}

// Asks levels.js for the best result reachable in the current level. The
// search runs beside the game and never holds the grade window back: a
// result that comes after the window opened is added to it then.
function findCeiling() {
  const asked = level;
  ceiling = null;
  Promise.resolve().then(() => bestScore(asked)).then(best => {
    if (level !== asked) return;
    ceiling = best;
    if (!graded || graded.best || !powered) return;
    graded.best = best;
    ctx.ui.showGrade(graded);
    emit('graded', graded);
  }).catch(error => console.warn('bestScore failed', error));
}

// Clears the desk and makes a level (or none) the current one
// in:  next – entry of LEVELS or null for the start menu
function enterLevel(next) {
  clearGame();
  level = next;
  if (level) findCeiling();
  emit('level', level);
  refreshUI();
}

// Toast naming the current level and its budget. in: key – message key
function announceLevel(key) {
  ctx.ui.toast(t(key, { name: t(level.nameKey), budget: money(level.budget) }), 'info');
}

// actions.startLevel: enters a level with an empty desk and the full budget
// in:  id – level id (1..5)
function startLevel(id) {
  const next = LEVELS.find(entry => entry.id === id);
  if (!next) return;
  enterLevel(next);
  announceLevel('core.toast.level');
}

// actions.restartLevel: the same level again from the start
function restartLevel() {
  if (!level) return;
  enterLevel(level);
  announceLevel('core.toast.restart');
}

// actions.giveUp: leaves the level, back to the start menu
function giveUp() {
  enterLevel(null);
  ctx.ui.showMenu();
}

// ============================================================
// Pointer: one raycaster for everything. Modules register what
// can be clicked in ctx.clickables; the nearest active one under
// the pointer gets the tooltip and the click.
// ============================================================
const CLICK_TRAVEL = 5;   // px the pointer may move between down and up and still count as a click
const IDLE_ONLY = ['idle'];
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const registry = new Set(); // { object, onClick, tooltip?, modes?, enabled? }
let hovered = null;         // registry entry under the pointer
let press = null;           // { x, y } of a left-button pointerdown inside the 3D view

// Aims the raycaster through the pointer.
// in:  event – pointer event
// out: THREE.Ray (reused on the next call: clone it to keep it), or null when
//      the pointer is over a UI window or outside the main 3D view
function pointerRay(event) {
  if (event.target.closest?.('[data-ui]')) return null;
  const rect = ctx.mainViewRect();
  const { clientX: x, clientY: y } = event;
  if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) return null;
  ndc.set(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  return raycaster.ray;
}

const clickables = {
  // Registers a clickable 3D object.
  // in:  entry – { object, onClick(hit, event), tooltip?: () => string | null,
  //               modes?: modes it reacts in (default ['idle']), enabled?: () => bool }
  // out: { remove() }
  add(entry) {
    registry.add(entry);
    return {
      remove() {
        registry.delete(entry);
        if (hovered === entry) dropHover();
      },
    };
  },
};

// out: true when the object and all its parents are visible
function isShown(object) {
  for (let o = object; o; o = o.parent) if (!o.visible) return false;
  return true;
}

// Finds the nearest active clickable under the pointer.
// in:  event – pointer event
// out: { entry, hit } or null
function pickClickable(event) {
  if (!ctx.pointerRay(event)) return null;
  const active = new Map();
  for (const entry of registry) {
    if ((entry.modes ?? IDLE_ONLY).includes(ctx.mode) && entry.enabled?.() !== false && isShown(entry.object)) active.set(entry.object, entry);
  }
  const hit = raycaster.intersectObjects([...active.keys()], true)[0];
  if (!hit) return null;
  let object = hit.object;
  while (!active.has(object)) object = object.parent; // the hit mesh belongs to a registered parent
  return { entry: active.get(object), hit };
}

// Forgets the hovered object: hides the tooltip, tells the hover effect
function dropHover() {
  renderer.domElement.style.cursor = '';
  ctx.ui.showTooltip(null, 0, 0);
  if (!hovered) return;
  hovered = null;
  emit('hover', null);
}

// Pointer moved: tooltip, cursor and 'hover' event for the clickable under it
// in:  event – pointermove event
function onPointerMove(event) {
  lastMove = event;
  const entry = event.buttons ? null : pickClickable(event)?.entry ?? null;
  renderer.domElement.style.cursor = entry ? 'pointer' : '';
  ctx.ui.showTooltip(entry?.tooltip?.() ?? null, event.clientX, event.clientY);
  if (entry === hovered) return;
  hovered = entry;
  emit('hover', entry?.object ?? null);
}

// Left button pressed: remembers where, if it is inside the 3D view
// in:  event – pointerdown event
function onPointerDown(event) {
  press = event.button === 0 && pointerRay(event) ? { x: event.clientX, y: event.clientY } : null;
}

// Left button released: a click if the pointer hardly moved since pointerdown
// (else it was a camera drag). The click goes to the carried part first,
// then to the clickable under the pointer; after it the hover is looked up again.
// in:  event – pointerup event
function onPointerUp(event) {
  const clicked = press && event.button === 0 && Math.hypot(event.clientX - press.x, event.clientY - press.y) < CLICK_TRAVEL;
  press = null;
  if (!clicked || (carry && carryClick(event))) return;
  const found = pickClickable(event);
  if (!found) return;
  found.entry.onClick(found.hit, event);
  // the click may have changed what is under the resting pointer: a window opened there, a tooltip has a new text
  if (document.elementFromPoint(event.clientX, event.clientY) === renderer.domElement) onPointerMove(event);
  else dropHover();
}

window.addEventListener('pointermove', onPointerMove);
window.addEventListener('pointerdown', onPointerDown);
window.addEventListener('pointerup', onPointerUp);
window.addEventListener('blur', dropHover);
document.documentElement.addEventListener('pointerleave', dropHover); // the pointer left the window
window.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !carry) return;
  event.stopImmediatePropagation(); // this Esc is used up: ui.js must not close a window with it as well
  putOnTable(carry.item);
});

// ============================================================
// Things on the desk that are always there to click
// ============================================================
const inLevel = () => !!level; // behind the start menu nothing reacts
clickables.add({ object: tablet, enabled: inLevel, tooltip: () => t('core.tip.tablet'), onClick: () => ctx.ui.openShop() });
clickables.add({ object: powerButton, enabled: inLevel, tooltip: () => t(powered ? 'core.tip.powerOff' : 'core.tip.powerOn'), onClick: pressPower });

// ============================================================
// Shared context and feature modules. Every module gets ctx, adds
// its own lil-gui folder, subscribes with ctx.on and may replace
// the overridable hooks at the end of ctx.
// ============================================================
const whilePowered = () => (powered ? 'core.toast.powerOffFirst' : null); // core's own guard: no changes while running

const ctx = {
  THREE, scene, camera, renderer, controls, viewport, gui,
  hemi, sun, fill, monitor, BOARD_Y,
  slots, slotById,
  cables: { main: false, cpu: false, gpu: false, wall: false }, // written by steps.js
  getBuild,
  mode: 'idle', setMode,
  tool: null, // 'screwdriver' | 'paste' while mode is 'tool' (written by steps.js)
  pointerRay, clickables,
  guards: { install: [whilePowered], remove: [whilePowered] },
  actions: { order: orderParts, returnPart, check, power: togglePower, reset, startLevel, restartLevel, giveUp, resetProgress },
  game: {
    get spent() { return spent; },
    get powered() { return powered; },
    get level() { return level; },
    get budget() { return level?.budget ?? 0; },
    get left() { return (level?.budget ?? 0) - spent; },
    inventory, steps, progress,
  },
  ui: null,     // set below from initUI
  audio: null,  // set below from initAudio
  on, emit,
  // overridable hooks
  render: () => renderer.render(scene, camera),
  mainViewRect: () => renderer.domElement.getBoundingClientRect(),
  animateInstall: (mesh, to, done) => { // interaction.js replaces this jump with a curved flight
    mesh.position.copy(to);
    done?.();
  },
};
if (import.meta.env.DEV) window.__pcb = ctx; // for test pages only, stripped from the production build

ctx.audio = initAudio(ctx);
ctx.ui = initUI(ctx);
initEnvironment(ctx);
initLighting(ctx);
initCamera(ctx);
initSteps(ctx);
initInteraction(ctx);
initViews(ctx);
initScreen(ctx);

on('buildChanged', () => {
  clearOutlines();
  if (carry) showMarkers(carry.item.part); // what fits may have changed
  refreshUI();
});
onLangChange(() => {
  gui.title(t('core.settings'));
  refreshUI();
});

// ============================================================
// Render loop
// ============================================================
const timer = new THREE.Timer();
timer.connect(document);

resize();
refreshUI();
renderer.setAnimationLoop(timestamp => {
  timer.update(timestamp);
  const dt = Math.min(timer.getDelta(), 0.05);
  const time = timer.getElapsed();
  updateTweens(dt);
  updateCarry(dt);
  updateTablet(time);
  updatePower(dt, time);
  emit('update', dt, time);
  controls.update();
  ctx.render();
});
