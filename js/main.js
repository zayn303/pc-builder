/*
 * PC Builder 3D – main.js
 * Scene setup, drag and drop of parts, cables, build check,
 * power-on and the HTML user interface.
 * Author:  Andrii Kolomiiets
 * Version: 2.0, 2026-12-01
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { BOARD, CATEGORIES, CATALOG, STEPS, checkBuild } from './parts.js';
import { GUI } from 'three/addons/libs/lil-gui.module.min.js';
import { makeBoard, makeCase, makeDesk, makeMonitor, makePart, makeCable } from './models.js';
import { initEnvironment } from './environment.js';
import { initLighting } from './lighting.js';
import { initInteraction } from './interaction.js';
import { initViews } from './views.js';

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
camera.position.set(4.5, 6, 7);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.4, 0.6);
controls.enableDamping = true;
controls.minDistance = 3;
controls.maxDistance = 14;
controls.maxPolarAngle = Math.PI * 0.47;
controls.update();

const hemi = new THREE.HemisphereLight(0xdde6ff, 0x2a2018, 1.1);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 2.4);
sun.position.set(4, 9, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 });
sun.shadow.camera.updateProjectionMatrix();
scene.add(sun);
const fill = new THREE.DirectionalLight(0xb8c8ff, 0.6);
fill.position.set(-5, 4, -2);
scene.add(fill);

const BOARD_Y = 0.12; // height of the motherboard's top surface

scene.add(makeDesk());
scene.add(makeCase());
const board = makeBoard();
board.position.y = BOARD_Y - 0.04;
scene.add(board);
board.updateMatrixWorld();
const monitor = makeMonitor();
monitor.group.position.set(0, 0, -3.4);
scene.add(monitor.group);

const cableGroup = new THREE.Group();
const highlightGroup = new THREE.Group();
scene.add(cableGroup, highlightGroup);

// ============================================================
// Slots: places on the board and in the case where parts go.
// RAM is listed A2, B2 first so keyboard install fills the
// dual-channel pair the board manual recommends.
// ============================================================
const SLOT_DEFS = [
  { id: 'cpu', type: 'cpu', label: 'the CPU socket', x: -0.2, y: BOARD_Y + 0.02, z: -0.6, w: 0.5, d: 0.5 },
  { id: 'cooler', type: 'cooler', label: 'the cooler mount', x: -0.2, y: BOARD_Y + 0.07, z: -0.6, w: 0.56, d: 0.56, requires: 'cpu' },
  { id: 'ram-a2', type: 'ram', short: 'A2', label: 'RAM slot A2', x: 0.62, y: BOARD_Y + 0.02, z: -0.6, w: 0.08, d: 1.35 },
  { id: 'ram-b2', type: 'ram', short: 'B2', label: 'RAM slot B2', x: 0.86, y: BOARD_Y + 0.02, z: -0.6, w: 0.08, d: 1.35 },
  { id: 'ram-a1', type: 'ram', short: 'A1', label: 'RAM slot A1', x: 0.5, y: BOARD_Y + 0.02, z: -0.6, w: 0.08, d: 1.35 },
  { id: 'ram-b1', type: 'ram', short: 'B1', label: 'RAM slot B1', x: 0.74, y: BOARD_Y + 0.02, z: -0.6, w: 0.08, d: 1.35 },
  { id: 'ssd', type: 'ssd', label: 'the M.2 slot', x: -0.35, y: BOARD_Y + 0.01, z: 0.15, w: 0.8, d: 0.22 },
  { id: 'gpu', type: 'gpu', label: 'the PCIe x16 slot', x: -0.55, y: BOARD_Y + 0.02, z: 0.55, w: 0.9, d: 0.08 },
  { id: 'psu', type: 'psu', label: 'the power supply bay', x: -0.6, y: 0.04, z: 2.5, w: 1.5, d: 1.4 },
];

const slots = SLOT_DEFS.map(def => {
  const marker = new THREE.Mesh(
    new THREE.BoxGeometry(def.w, 0.03, def.d),
    new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.3, depthWrite: false }),
  );
  marker.position.set(def.x, def.y + 0.02, def.z);
  marker.visible = false;
  scene.add(marker);
  return { ...def, pos: new THREE.Vector3(def.x, def.y, def.z), marker, part: null, mesh: null };
});

const slotById = id => slots.find(s => s.id === id);
const slotAvailable = s => !s.part && (!s.requires || slotById(s.requires).part);
const categoryLabel = type => CATEGORIES.find(c => c.type === type).label.toLowerCase();

// ============================================================
// Installing and removing parts
// ============================================================
let powered = false;

// Returns why the part cannot go in right now, or null if it can
function blockedReason(part) {
  if (powered) return 'Turn the PC off before changing parts.';
  const own = slots.filter(s => s.type === part.type);
  if (own.some(slotAvailable)) return null;
  if (own.some(s => s.requires && !slotById(s.requires).part)) return 'Install the processor first. The cooler sits on top of it.';
  return `There is no free ${categoryLabel(part.type)} slot. Click an installed part to take it out.`;
}

function installPart(part, slot, mesh) {
  slot.part = part;
  slot.mesh = mesh;
  mesh.userData.slotId = slot.id;
  ctx.animateInstall(mesh, slot.pos);
  setStatus(`${part.name} installed into ${slot.label}.`, 'ok');
  onBuildChanged();
}

function removePart(slot) {
  if (powered) return setStatus('Turn the PC off before changing parts.', 'warn');
  const onTop = slots.find(s => s.requires === slot.id && s.part);
  if (onTop) return setStatus(`Take out the ${onTop.part.name} first. It sits on top of the ${slot.part.name}.`, 'warn');
  setStatus(`${slot.part.name} taken out.`, 'info');
  scene.remove(slot.mesh);
  disposeObject(slot.mesh);
  slot.part = null;
  slot.mesh = null;
  onBuildChanged();
}

// Keyboard alternative to drag and drop: first free slot of the type
function quickInstall(part) {
  const reason = blockedReason(part);
  if (reason) return setStatus(reason, 'warn');
  const slot = slots.find(s => s.type === part.type && slotAvailable(s));
  const mesh = makePart(part);
  mesh.position.set(slot.x, slot.y + 0.5, slot.z);
  scene.add(mesh);
  installPart(part, slot, mesh);
}

function resetBuild() {
  setPower(false);
  for (const slot of slots) {
    if (!slot.mesh) continue;
    scene.remove(slot.mesh);
    disposeObject(slot.mesh);
    slot.part = null;
    slot.mesh = null;
  }
  setStatus('All parts taken out. Start again with the processor.', 'info');
  onBuildChanged();
}

function onBuildChanged() {
  clearHighlights();
  updateCables();
  renderParts();
  renderStep();
  resultsEl.replaceChildren(heading('Check'), note('Run the check to see what is missing or wrong.'));
  emit('buildChanged');
}

// ============================================================
// Drag and drop from the parts list into the 3D scene
// ============================================================
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const dropPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -BOARD_Y);
let drag = null; // { part, mesh, target }

// Aims the raycaster at the pointer; false when the pointer is outside the 3D view
function setPointer(event) {
  const rect = ctx.mainViewRect();
  const { clientX: x, clientY: y } = event;
  if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) return false;
  pointer.set(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  return true;
}

function startDrag(part, event) {
  const reason = blockedReason(part);
  if (reason) return setStatus(reason, 'warn');
  const mesh = makePart(part);
  setGhost(mesh, true);
  mesh.visible = false;
  scene.add(mesh);
  drag = { part, mesh, target: null };
  controls.enabled = false;
  document.body.classList.add('dragging');
  slots.filter(s => s.type === part.type && slotAvailable(s)).forEach(s => (s.marker.visible = true));
  moveDrag(event);
}

function moveDrag(event) {
  if (!drag) return;
  const hit = setPointer(event) && raycaster.ray.intersectPlane(dropPlane, new THREE.Vector3());
  if (!hit) {
    drag.mesh.visible = false;
    drag.target = null;
    refreshMarkers();
    return;
  }
  // snap to the nearest free slot of this type within reach
  let best = null;
  let bestDist = Infinity;
  for (const s of slots) {
    if (s.type !== drag.part.type || !slotAvailable(s)) continue;
    const dist = Math.hypot(hit.x - s.x, hit.z - s.z);
    const reach = Math.max(0.45, Math.min(s.w, s.d) / 2 + 0.3);
    if (dist < reach && dist < bestDist) {
      best = s;
      bestDist = dist;
    }
  }
  drag.target = best;
  const at = best ?? { x: hit.x, y: BOARD_Y, z: hit.z };
  drag.mesh.position.set(at.x, at.y + 0.5, at.z);
  drag.mesh.visible = true;
  refreshMarkers();
  setStatus(best ? `Release to install into ${best.label}.` : 'Move the part over a green slot.', 'info');
}

function endDrag() {
  if (!drag) return;
  const { part, mesh, target } = drag;
  drag = null;
  controls.enabled = true;
  document.body.classList.remove('dragging');
  slots.forEach(s => (s.marker.visible = false));
  if (!target) {
    scene.remove(mesh);
    disposeObject(mesh);
    setStatus('Part put back. Drop it onto a green slot to install it.', 'info');
    return;
  }
  setGhost(mesh, false);
  installPart(part, target, mesh);
}

function refreshMarkers() {
  for (const s of slots) s.marker.material.opacity = s === drag?.target ? 0.85 : 0.3;
}

function setGhost(obj, on) {
  obj.traverse(o => {
    if (!o.isMesh) return;
    for (const m of [o.material].flat()) {
      m.transparent = on;
      m.opacity = on ? 0.55 : 1;
    }
    o.castShadow = !on;
  });
}

window.addEventListener('pointermove', moveDrag);
window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', () => {
  if (drag) drag.target = null;
  endDrag();
});
window.addEventListener('keydown', e => {
  if (e.key === 'Escape' && drag) {
    drag.target = null;
    endDrag();
  }
});

// ============================================================
// Clicking an installed part takes it out; hovering names it
// ============================================================
const tooltip = document.getElementById('tooltip');
let downAt = null;

function pickInstalled(event) {
  if (!setPointer(event)) return null;
  const meshes = slots.filter(s => s.mesh).map(s => s.mesh);
  let obj = raycaster.intersectObjects(meshes, true)[0]?.object;
  while (obj && obj.userData.slotId === undefined) obj = obj.parent;
  return obj ? slotById(obj.userData.slotId) : null;
}

renderer.domElement.addEventListener('pointerdown', e => (downAt = { x: e.clientX, y: e.clientY }));
renderer.domElement.addEventListener('pointerup', e => {
  if (!downAt || drag) return;
  const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
  downAt = null;
  if (moved > 5) return; // that was a camera drag, not a click
  const slot = pickInstalled(e);
  if (slot) removePart(slot);
});
renderer.domElement.addEventListener('pointermove', e => {
  const slot = drag || e.buttons ? null : pickInstalled(e);
  renderer.domElement.style.cursor = slot ? 'pointer' : '';
  tooltip.hidden = !slot;
  if (!slot) return;
  const rect = viewport.getBoundingClientRect();
  tooltip.textContent = `${slot.part.name} · click to take out`;
  tooltip.style.left = `${e.clientX - rect.left + 14}px`;
  tooltip.style.top = `${e.clientY - rect.top + 14}px`;
});
renderer.domElement.addEventListener('pointerleave', () => (tooltip.hidden = true));

// ============================================================
// Power cables, drawn automatically once the PSU is in its bay
// ============================================================
function updateCables() {
  for (const c of [...cableGroup.children]) {
    cableGroup.remove(c);
    disposeObject(c);
  }
  const psu = slotById('psu');
  if (!psu.mesh) return;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const port = (slot, name) => slot.pos.clone().add(slot.mesh.userData.ports[name]);
  const boardPort = name => board.localToWorld(board.userData.ports[name].clone());

  // 24-pin main power along the front wall to the right edge of the board
  const main = port(psu, 'main');
  const atx = boardPort('main');
  cableGroup.add(makeCable([main, V(0.3, 0.7, 1.5), V(1.33, 0.6, 1.3), V(1.33, 0.5, 0.2), V(atx.x, atx.y + 0.35, atx.z), atx]));

  // 8-pin CPU power along the rear wall to the top-left corner
  const cpu = port(psu, 'cpu');
  const eps = boardPort('cpu');
  cableGroup.add(makeCable([cpu, V(-1.2, 0.8, 1.4), V(-1.32, 0.9, 0.2), V(-1.3, 0.85, -1.2), V(eps.x, eps.y + 0.35, eps.z), eps]));

  // PCIe power to the top edge of the graphics card
  const gpu = slotById('gpu');
  if (gpu.mesh) {
    const from = port(psu, 'gpu');
    const to = port(gpu, 'power');
    cableGroup.add(makeCable([from, V(from.x, 0.9, from.z - 0.3), V(to.x, to.y + 0.45, to.z + 0.5), V(to.x, to.y + 0.25, to.z), to]));
  }
}

// ============================================================
// Check and power
// ============================================================
let fx = { spin: [], leds: [] };
let debugBlinkUntil = 0;
const timer = new THREE.Timer();
timer.connect(document);

function clearHighlights() {
  for (const h of [...highlightGroup.children]) {
    highlightGroup.remove(h);
    h.dispose();
  }
}

function runCheck() {
  const result = checkBuild(slots);
  clearHighlights();
  for (const id of result.bad) {
    const slot = slotById(id);
    if (!slot.mesh) continue;
    const bounds = new THREE.Box3().setFromObject(slot.mesh).expandByScalar(0.04);
    highlightGroup.add(new THREE.Box3Helper(bounds, 0xff4d4d));
  }
  renderResults(result);
  return result;
}

function setPower(on) {
  powered = on;
  btnPower.classList.toggle('on', on);
  btnPower.textContent = on ? '⏻ Turn off' : '⏻ Power';
  if (on) {
    fx = { spin: [], leds: [] };
    for (const s of slots) {
      s.mesh?.traverse(o => {
        if (o.userData.spin) fx.spin.push(o);
        if (o.userData.led) fx.leds.push(o.material);
      });
    }
    monitor.draw(biosLines());
  } else {
    fx.leds.forEach(m => m.emissive.setHex(0x000000));
    fx = { spin: [], leds: [] };
    monitor.draw(['No signal'], { fg: '#5c6370', center: true });
  }
  emit('power', on);
}

function pressPower() {
  if (powered) {
    setPower(false);
    return setStatus('PC turned off.', 'info');
  }
  const result = runCheck();
  if (!result.passed) {
    debugBlinkUntil = timer.getElapsed() + 2.5;
    return setStatus('The PC does not start. Fix the problems in the check list.', 'error');
  }
  setPower(true);
  setStatus('The PC starts. Look at the monitor.', 'ok');
}

function biosLines() {
  const of = type => slots.filter(s => s.type === type && s.part);
  const cpu = of('cpu')[0].part;
  const sticks = of('ram');
  const gpu = of('gpu')[0];
  const ssd = of('ssd')[0];
  const gb = sticks.reduce((n, s) => n + s.part.gb, 0);
  const dual = new Set(sticks.map(s => s.short[0])).size === 2;
  return [
    `BIOS  ·  ${BOARD.name}`,
    '',
    `CPU       ${cpu.name} @ ${cpu.ghz} GHz`,
    `Memory    ${gb} GB ${BOARD.ram}, ${dual ? 'dual' : 'single'} channel`,
    `Graphics  ${gpu ? gpu.part.name : 'integrated'}`,
    `Storage   ${ssd ? ssd.part.name : 'none'}`,
    '',
    ssd ? 'POST OK. Booting from NVMe ...' : 'POST OK. No boot device found.',
  ];
}

// ============================================================
// HTML user interface
// ============================================================
const partsEl = document.getElementById('parts');
const resultsEl = document.getElementById('results');
const stepEl = document.getElementById('step');
const statusEl = document.getElementById('status');
const btnPower = document.getElementById('btn-power');
const splash = document.getElementById('splash');
const confirmBox = document.getElementById('confirm');

const heading = text => Object.assign(document.createElement('h3'), { textContent: text });
const note = text => Object.assign(document.createElement('p'), { className: 'muted', textContent: text });

function setStatus(text, level = 'info') {
  statusEl.textContent = text;
  statusEl.className = level;
}

function renderParts() {
  partsEl.replaceChildren();
  for (const cat of CATEGORIES) {
    partsEl.append(heading(cat.label));
    for (const part of CATALOG.filter(p => p.type === cat.type)) {
      const card = document.createElement('div');
      card.className = 'part';
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', `${part.name}. Drag into the case, or press Enter to install.`);
      const name = Object.assign(document.createElement('span'), { className: 'part-name', textContent: part.name });
      const spec = Object.assign(document.createElement('span'), { className: 'part-spec', textContent: part.spec });
      card.append(name, spec);
      const count = slots.filter(s => s.part === part).length;
      if (count) card.append(Object.assign(document.createElement('span'), { className: 'part-badge', textContent: count > 1 ? `${count}× in` : 'in' }));
      card.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        e.preventDefault();
        startDrag(part, e);
      });
      card.addEventListener('keydown', e => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        quickInstall(part);
      });
      partsEl.append(card);
    }
  }
}

function renderStep() {
  const i = STEPS.findIndex(st => !slots.some(s => s.type === st.type && s.part));
  stepEl.replaceChildren();
  if (i === -1) {
    stepEl.textContent = 'All parts are in. Run the check, then press Power.';
    return;
  }
  const label = Object.assign(document.createElement('b'), { textContent: `Step ${i + 1}/${STEPS.length}` });
  stepEl.append(label, ` ${STEPS[i].text}`);
}

function renderResults(result) {
  const errors = result.items.filter(i => i.level === 'error').length;
  const summary = document.createElement('p');
  summary.className = `summary ${result.passed ? 'ok' : 'error'}`;
  summary.textContent = result.passed ? 'The build can start. Press Power.' : `${errors} ${errors === 1 ? 'problem' : 'problems'} to fix before the PC can start.`;
  const list = document.createElement('ul');
  for (const item of result.items) list.append(Object.assign(document.createElement('li'), { className: item.level, textContent: item.text }));
  resultsEl.replaceChildren(heading('Check'), summary, list);
}

document.getElementById('board-info').textContent = `${BOARD.name} · socket ${BOARD.socket} · 4× ${BOARD.ram} · PCIe x16 · M.2`;
document.getElementById('btn-check').addEventListener('click', () => {
  const result = runCheck();
  setStatus(result.passed ? 'Check passed.' : 'Check found problems. Wrong parts are outlined in red.', result.passed ? 'ok' : 'error');
});
btnPower.addEventListener('click', pressPower);
document.getElementById('btn-about').addEventListener('click', () => (splash.hidden = false));
document.getElementById('btn-start').addEventListener('click', () => (splash.hidden = true));
document.getElementById('btn-reset').addEventListener('click', () => (confirmBox.hidden = false));
document.getElementById('confirm-no').addEventListener('click', () => (confirmBox.hidden = true));
document.getElementById('confirm-yes').addEventListener('click', () => {
  confirmBox.hidden = true;
  resetBuild();
});

// ============================================================
// Animation and render loop
// ============================================================
const tweens = [];

function animateTo(obj, to, duration = 0.3) {
  tweens.push({ obj, from: obj.position.clone(), to: to.clone(), t: 0, duration });
}

function disposeObject(obj) {
  obj.traverse(o => {
    if (!o.isMesh) return;
    o.geometry.dispose();
    // stdMaterial: the original kept by lighting.js while another model is shown
    for (const m of new Set([o.material, o.userData.stdMaterial].flat().filter(Boolean))) {
      m.map?.dispose();
      m.dispose();
    }
  });
}

function resize() {
  const { clientWidth: w, clientHeight: h } = viewport;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(viewport);

renderer.setAnimationLoop(timestamp => {
  timer.update(timestamp);
  const dt = Math.min(timer.getDelta(), 0.05);
  const time = timer.getElapsed();

  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i];
    tw.t = Math.min(1, tw.t + dt / tw.duration);
    tw.obj.position.lerpVectors(tw.from, tw.to, 1 - (1 - tw.t) ** 3); // ease-out cubic
    if (tw.t === 1) tweens.splice(i, 1);
  }

  if (powered) {
    fx.spin.forEach(f => (f.rotation.y += dt * 18));
    fx.leds.forEach((m, i) => m.emissive.setHSL((time * 0.15 + i * 0.12) % 1, 1, 0.5));
  }
  const blinking = time < debugBlinkUntil && Math.floor(time * 4) % 2 === 0;
  board.userData.debugLed.emissive.setHex(blinking ? 0xff2020 : 0x000000);

  emit('update', dt, time);
  controls.update();
  ctx.render();
});

// ============================================================
// Feature modules (course topics), each in its own file.
// They get the shared context below, add their own lil-gui
// folder and subscribe to events with ctx.on(name, fn):
//   'update'(dt, time)  every frame
//   'power'(on)         PC turned on / off
//   'buildChanged'()    a part was installed or removed
// They may replace the overridable hooks of ctx.
// ============================================================
const listeners = {};
function emit(name, ...args) {
  (listeners[name] ?? []).forEach(fn => fn(...args));
}

const gui = new GUI({ title: 'Scene settings', container: viewport });
gui.close();

const ctx = {
  THREE, scene, camera, renderer, controls, viewport, gui,
  board, monitor, slots, slotById, BOARD_Y,
  hemi, sun, fill,
  isPowered: () => powered,
  setStatus,
  on: (name, fn) => (listeners[name] ??= []).push(fn),
  // overridable hooks
  render: () => renderer.render(scene, camera),
  mainViewRect: () => renderer.domElement.getBoundingClientRect(),
  animateInstall: (mesh, to) => animateTo(mesh, to),
};

initEnvironment(ctx);
initLighting(ctx);
initInteraction(ctx);
initViews(ctx);

resize();
onBuildChanged();
setStatus('Drag the processor from the list onto the green socket.', 'info');
