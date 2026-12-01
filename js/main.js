/*
 * PC Builder 3D – main.js
 * Core of the game: scene, the shared context (ctx) every module gets,
 * slots, order → delivery box → unpacking, carrying parts by pointer,
 * installing and removing them, build check, power-on and grade.
 * Windows and toasts live in ui.js, the manual steps (screws, lever,
 * paste, cables, PSU switch) in steps.js.
 * Author:  Andrii Kolomiiets
 * Version: 3.0, 2026-12-01
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GUI } from 'three/addons/libs/lil-gui.module.min.js';
import { addMessages, t, onLangChange } from './i18n.js';
import { checkBuild, gradeBuild } from './parts.js';
import { makeCase, makeDeliveryBox, makeDesk, makeMonitor, makePart, makeSideTable } from './models.js';
import { initAudio } from './audio.js';
import { initUI } from './ui.js';
import { initEnvironment } from './environment.js';
import { initLighting } from './lighting.js';
import { initCamera } from './camera.js';
import { initSteps } from './steps.js';
import { initInteraction } from './interaction.js';
import { initViews } from './views.js';

// ============================================================
// Texts
// ============================================================
addMessages({
  en: {
    'core.settings': 'Scene settings',
    'core.tip.box': 'Delivery box · click to unpack',
    'core.tip.table': '{name} · click to pick up',
    'core.tip.installed': '{name} · click to take out',
    'core.hint.carry': 'Click a green slot to install the part · click the side table to put it down · Esc puts it back',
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
    'core.step.order': 'Open the shop and order the parts.',
    'core.step.unbox': 'Click the delivery box on the side table to unpack it.',
    'core.step.board': 'Pick up the motherboard and put it into the case.',
    'core.step.boardScrews': 'Fasten the motherboard with screws ({n}/{of}).',
    'core.step.leverOpen': 'Open the lever of the CPU socket.',
    'core.step.cpu': 'Place the processor into the socket.',
    'core.step.leverLock': 'Close the lever to lock the processor.',
    'core.step.paste': 'Put thermal paste on the processor.',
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
    'core.step.power': 'Press Power.',
    'core.bios.noSignal': 'No signal',
    'core.bios.cpu': 'CPU',
    'core.bios.memory': 'Memory',
    'core.bios.graphics': 'Graphics',
    'core.bios.storage': 'Storage',
    'core.bios.dual': 'dual channel',
    'core.bios.single': 'single channel',
    'core.bios.integrated': 'integrated',
    'core.bios.none': 'none',
    'core.bios.boot': 'POST OK. Booting from NVMe ...',
    'core.bios.noBoot': 'POST OK. No boot device found.',
  },
  sk: {
    'core.settings': 'Nastavenia scény',
    'core.tip.box': 'Balík · kliknutím ho rozbalíte',
    'core.tip.table': '{name} · kliknutím zdvihnete',
    'core.tip.installed': '{name} · kliknutím vyberiete',
    'core.hint.carry': 'Kliknutím na zelený slot diel vložíte · kliknutím na bočný stolík ho odložíte · Esc ho vráti späť',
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
    'core.step.order': 'Otvorte obchod a objednajte diely.',
    'core.step.unbox': 'Kliknite na balík na bočnom stolíku a rozbaľte ho.',
    'core.step.board': 'Zdvihnite základnú dosku a vložte ju do skrinky.',
    'core.step.boardScrews': 'Priskrutkujte základnú dosku ({n}/{of}).',
    'core.step.leverOpen': 'Otvorte páčku pätice procesora.',
    'core.step.cpu': 'Vložte procesor do pätice.',
    'core.step.leverLock': 'Zatvorte páčku, aby procesor držal.',
    'core.step.paste': 'Naneste na procesor teplovodivú pastu.',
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
    'core.step.power': 'Stlačte tlačidlo napájania.',
    'core.bios.noSignal': 'Žiadny signál',
    'core.bios.cpu': 'Procesor',
    'core.bios.memory': 'Pamäť',
    'core.bios.graphics': 'Grafika',
    'core.bios.storage': 'Úložisko',
    'core.bios.dual': 'dvojkanálový režim',
    'core.bios.single': 'jednokanálový režim',
    'core.bios.integrated': 'integrovaná',
    'core.bios.none': 'žiadne',
    'core.bios.boot': 'POST OK. Zavádza sa systém z NVMe ...',
    'core.bios.noBoot': 'POST OK. Nenašlo sa zavádzacie zariadenie.',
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

const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
camera.position.set(6.2, 8.8, 13.2);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(4.4, 0, 0.8); // between the case and the side table: both in view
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
gui.hide(); // the dock of ui.js shows it

// ============================================================
// World: desk, case, monitor, side table
// ============================================================
const BOARD_Y = 0.12; // height of the motherboard's top surface
const TABLE = { minX: 6.6, maxX: 12.6, minZ: -4.5, maxZ: 5.5 }; // side table top (y = 0), as deep as the desk

const monitor = makeMonitor();
monitor.group.position.set(0, 0, -3.4);
const sideTable = makeSideTable(TABLE.maxX - TABLE.minX, TABLE.maxZ - TABLE.minZ);
sideTable.position.set((TABLE.minX + TABLE.maxX) / 2, 0, (TABLE.minZ + TABLE.maxZ) / 2);
scene.add(makeDesk(), makeCase(), monitor.group, sideTable);

const outlines = new THREE.Group(); // red boxes around parts the check found wrong
scene.add(outlines);

// ============================================================
// Events between modules: ctx.on(name, fn) / ctx.emit(name, ...args)
//   update(dt, time) · ordered(items) · installed(slot) · removed(slot)
//   buildChanged() · power(on) · reset() · hover(object | null)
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
const GPU_SLOT_WATTS = 75; // a graphics card drawing more than the PCIe slot gives needs its own power cable
const MARKER_IDLE = 0.3;   // opacity of a marker the carried part fits
const MARKER_SNAP = 0.85;  // opacity of the marker the part has snapped to

const slots = SLOT_DEFS.map(({ x, y, z, ...def }) => {
  const marker = new THREE.Mesh(
    new THREE.BoxGeometry(def.w, 0.03, def.d),
    new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: MARKER_IDLE, depthWrite: false }),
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

// Shows the green markers of the free slots a part type fits; no type hides all
// in:  type – part type or undefined
function showMarkers(type) {
  for (const s of slots) s.marker.visible = s.type === type && slotFree(s);
}

// ============================================================
// Game state
// ============================================================
const items = [];                           // unpacked parts: { part, mesh, clickable, rest, fp, where, home, slot }
const delivery = { queue: [], box: null };  // orders on their way; box: { group, setOpen, parts (until unpacked), clickable }
const clock = { start: null, frozenAt: null }; // build timer (ms): runs from the first order, stands still while powered
let spent = 0;        // EUR of everything ordered
let powered = false;
let carry = null;     // { item, target: slot | null } while a part is in the hand

// out: name of a part as shown to the player, e.g. "AMD Ryzen 5 5600"
function fullName(part) {
  return `${part.brand} ${part.name}`;
}

// out: seconds of building since the first order
function buildSeconds() {
  return clock.start === null ? 0 : Math.round(((clock.frozenAt ?? performance.now()) - clock.start) / 1000);
}

// out: every bought part and where it is: [{ part, where: 'table' | 'hand' | 'installed' }];
//      parts still in a box count as on the table
function inventory() {
  const boxed = [...delivery.queue.flat(), ...(delivery.box?.parts ?? [])];
  return [...items.map(({ part, where }) => ({ part, where })), ...boxed.map(part => ({ part, where: 'table' }))];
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
// the graphics power cable only for a card that needs one.
// out: [{ key, params, done }]
function steps() {
  const b = getBuild();
  const ordered = clock.start !== null;
  const owned = new Set(inventory().map(entry => entry.part.type));
  const step = (name, done, params = {}) => ({ key: `core.step.${name}`, params, done: !!done });
  const screws = (name, type) => step(name, b[type] && b[type].screws >= b[type].screwsNeeded,
    { n: b[type]?.screws ?? 0, of: b[type]?.screwsNeeded ?? SCREWS[type] });
  const optional = (type, list) => (!ordered || owned.has(type) ? list : []);
  return [
    step('order', ordered),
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
    ...(b.gpu?.part.watts > GPU_SLOT_WATTS ? [step('cableGpu', b.cables.gpu)] : []),
    step('cableWall', b.cables.wall),
    step('switch', b.psu?.switchOn),
    step('power', powered),
  ];
}

// Shows the next thing to do in the hint line ("3/22 text": ui.js turns the
// leading counter into a badge) and redraws the UI
function refreshUI() {
  const list = steps();
  const next = list.findIndex(s => !s.done);
  const hint = carry ? t('core.hint.carry') : next === -1 ? t('core.hint.done') : `${next + 1}/${list.length} ${t(list[next].key, list[next].params)}`;
  ctx.ui.setHint(hint);
  ctx.ui.refresh();
}

// Changes the interaction mode. in: mode – 'idle' | 'carry' | 'cable' | 'busy'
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
const PARTS_ZONE = { minX: 6.75, maxX: 12.45, minZ: -1.7, maxZ: 5.35 }; // the rest of the table is for parts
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
  const taken = items.filter(other => other !== item && other.home).map(other => rectAt(other.fp, other.home));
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
    tooltip: () => t(item.slot ? 'core.tip.installed' : 'core.tip.table', { name: fullName(item.part) }),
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

// Makes the item of a bought part, still hidden, lying as it will on the table.
// in:  part – catalog entry, at – Vector3 where the model starts
// out: item { part, mesh, clickable, rest, fp, where, home, slot }
function makeItem(part, at) {
  const item = { part, rest: REST_POSE[part.type] ?? UPRIGHT, where: 'table', home: null, slot: null };
  addMesh(item, at, item.rest);
  item.mesh.visible = false;
  const box = new THREE.Box3().setFromObject(item.mesh); // footprint on the table, relative to the part's origin
  item.fp = { minX: box.min.x - at.x, maxX: box.max.x - at.x, minZ: box.min.z - at.z, maxZ: box.max.z - at.z, minY: box.min.y - at.y };
  return item;
}

// actions.order: pays for the parts and sends a box with them
// in:  order – [{ part, qty }]
function orderParts(order) {
  const parts = order.flatMap(({ part, qty }) => Array(qty).fill(part));
  if (!parts.length) return;
  spent += parts.reduce((sum, part) => sum + part.price, 0);
  clock.start ??= performance.now();
  delivery.queue.push(parts);
  ctx.audio.play('cash');
  emit('ordered', order);
  refreshUI();
  after(DELIVERY_DELAY, deliverNext);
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
  const fresh = box.parts.map(part => makeItem(part, inside)).sort((a, b) => area(b) - area(a));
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
const CARRY_AREA = { minX: -6.5, maxX: 13, minZ: -5, maxZ: 6 }; // the part stays over desk and side table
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
  carry = { item, target: null };
  item.where = 'hand';
  carryGoal.copy(mesh.position).setY(CARRY_Y);
  setGhost(mesh, true);
  showMarkers(part.type);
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
  mesh.position.lerp(carryGoal, k);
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

// Puts the carried part into a slot if every install guard agrees;
// a guard's message is shown and the part stays in the hand.
// in:  item – carried item, slot – free slot of its type
function install(item, slot) {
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
// Check, power, grade, reset
// ============================================================
const GRADE_DELAY = 2.5;  // seconds from power-on to the grade window
const BLINK_TIME = 2.5;   // seconds the debug LED blinks after a failed start
const LED_WHITE = new THREE.Color(0xf4f8ff);
const LED_ICE = new THREE.Color(0x7dd3fc);
const fx = { spin: [], leds: [] }; // fan rotors and LED strips of the running PC
let gradeAt = 0;     // game time at which the grade window opens (0 = not pending)
let blinkFor = 0;    // seconds the debug LED still blinks

// Removes the red outlines of the last check
function clearOutlines() {
  for (const helper of [...outlines.children]) {
    outlines.remove(helper);
    helper.dispose();
  }
}

// actions.check: checks the build, outlines wrong parts in red, shows the list
// out: result of checkBuild
function check() {
  const result = checkBuild(getBuild());
  clearOutlines();
  for (const id of result.bad) {
    const { mesh } = slotById(id);
    if (mesh) outlines.add(new THREE.Box3Helper(new THREE.Box3().setFromObject(mesh).expandByScalar(0.04), 0xff4d4d));
  }
  ctx.ui.showCheck(result);
  return result;
}

// Draws the monitor: "No signal" while off, the BIOS summary of the build while on
function drawMonitor() {
  if (!powered) return monitor.draw([t('core.bios.noSignal')], { fg: '#5c6370', center: true });
  const { board, cpu, ram, gpu, ssd } = getBuild();
  const row = (label, value) => `${t(`core.bios.${label}`).padEnd(11)}${value}`;
  const gb = ram.reduce((sum, stick) => sum + stick.part.gb, 0);
  const dual = new Set(ram.map(stick => stick.slot[0])).size === 2;
  monitor.draw([
    `BIOS  ·  ${fullName(board.part)}`,
    '',
    row('cpu', `${fullName(cpu.part)} @ ${cpu.part.ghz} GHz`),
    row('memory', `${gb} GB ${board.part.ram}, ${t(dual ? 'core.bios.dual' : 'core.bios.single')}`),
    row('graphics', gpu ? fullName(gpu.part) : t('core.bios.integrated')),
    row('storage', ssd ? fullName(ssd.part) : t('core.bios.none')),
    '',
    t(ssd ? 'core.bios.boot' : 'core.bios.noBoot'),
  ]);
}

// Turns the PC on or off: fans, LED strips, monitor, build timer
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
  drawMonitor();
  ctx.ui.setPowered(onNow);
  emit('power', onNow);
  refreshUI();
}

// Every frame: spinning fans, the calm white ↔ ice blue LED gradient, the
// blinking debug LED after a failed start and the delayed grade window.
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
      ctx.ui.showGrade(gradeBuild(getBuild()));
    }
  }
  if (!blinkFor) return;
  blinkFor = Math.max(0, blinkFor - dt);
  slotById('board').mesh?.userData.debugLed.emissive.setHex(Math.floor(blinkFor * 4) % 2 ? 0xff2020 : 0x000000);
}

// actions.power: the power button. Off → on only if the check passes;
// otherwise the debug LED blinks and the first error is named.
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
    return ctx.ui.toast(t('core.toast.bootFail', { reason: t(first.key, first.params) }), 'error');
  }
  setPower(true);
  gradeAt = timer.getElapsed() + GRADE_DELAY;
  ctx.ui.toast(t('core.toast.booted'), 'ok');
}

// actions.reset: back to an empty desk – parts, box, flags, cables, money and timer
function reset() {
  if (powered) setPower(false);
  if (carry) letGo();
  tweens.length = 0;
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
  setMode('idle');
  emit('reset');
  emit('buildChanged');
  ctx.ui.toast(t('core.toast.reset'), 'info');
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
// then to the clickable under the pointer.
// in:  event – pointerup event
function onPointerUp(event) {
  const clicked = press && event.button === 0 && Math.hypot(event.clientX - press.x, event.clientY - press.y) < CLICK_TRAVEL;
  press = null;
  if (!clicked || (carry && carryClick(event))) return;
  const found = pickClickable(event);
  found?.entry.onClick(found.hit, event);
}

window.addEventListener('pointermove', onPointerMove);
window.addEventListener('pointerdown', onPointerDown);
window.addEventListener('pointerup', onPointerUp);
window.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !carry) return;
  event.stopImmediatePropagation(); // this Esc is used up: ui.js must not close a window with it as well
  putOnTable(carry.item);
});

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
  pointerRay, clickables,
  guards: { install: [whilePowered], remove: [whilePowered] },
  actions: { order: orderParts, check, power: togglePower, reset },
  game: {
    get spent() { return spent; },
    get powered() { return powered; },
    inventory, steps,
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

on('buildChanged', () => {
  clearOutlines();
  refreshUI();
});
onLangChange(() => {
  gui.title(t('core.settings'));
  drawMonitor();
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
  updatePower(dt, time);
  emit('update', dt, time);
  controls.update();
  ctx.render();
});
