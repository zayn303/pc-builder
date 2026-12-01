/*
 * PC Builder 3D – environment.js
 * The room around the desk: textured floor, walls or a sky panorama,
 * linear fog, textures on the desk and the case, keyboard and mouse
 * loaded from OBJ + MTL, the hinged glass case panel and keyboard
 * camera movement (WASD / arrows, scaled by delta time).
 * Author:  Andrii Kolomiiets
 * Version: 2.0, 2026-12-01
 */
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { MTLLoader } from 'three/addons/loaders/MTLLoader.js';

const ROOM = 44;           // room width and depth
const ROOM_H = 30;         // room height
const PANEL_OPEN = 1.9;    // hinge angle of the open case panel (rad)
const PAN_SPEED = 4;       // keyboard camera speed (units per second)
const PAN_LIMIT = { x: 4, zMin: -3, zMax: 5 }; // where the orbit target may go
const PAN_KEYS = {         // key code → [right, forward]
  KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};

// URL of a file in public/, also when the app is served from a sub-path
const asset = path => import.meta.env.BASE_URL + path;

// ============================================================
// Entry point
// ============================================================
// in:  ctx – shared context from main.js
export function initEnvironment(ctx) {
  const settings = {
    fog: true, fogNear: 16, fogFar: 48, fogColor: '#15181d',
    floorRepeat: 8, showRoom: true, panelOpen: true,
  };
  const room = makeRoom(ctx);
  const fog = new ctx.THREE.Fog(settings.fogColor, settings.fogNear, settings.fogFar);
  ctx.scene.fog = fog;

  loadTextures(ctx, room, settings);
  loadPeripherals(ctx);
  initCasePanel(ctx, settings);
  initKeyboard(ctx, settings);
  initGui(ctx, settings, room, fog);
}

// ============================================================
// Room: floor under the desk, walls, sky sphere
// ============================================================
// Floor and walls sit on the bottom of the desk legs; the sky sphere is
// the alternative backdrop when the room is hidden.
// in:  ctx
// out: { floor, walls, sky } meshes, already in the scene
function makeRoom({ THREE, scene }) {
  const floorY = new THREE.Box3().setFromObject(scene.getObjectByName('desk')).min.y;

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM, ROOM), new THREE.MeshStandardMaterial({ color: 0x8c919a, roughness: 0.7 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = floorY;
  floor.receiveShadow = true;

  const walls = new THREE.Mesh(new THREE.BoxGeometry(ROOM, ROOM_H, ROOM), new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: 0.9, side: THREE.BackSide }));
  walls.position.y = floorY - 0.05 + ROOM_H / 2; // bottom face just under the floor
  walls.receiveShadow = true;

  const skyGeometry = new THREE.SphereGeometry(60, 48, 24);
  skyGeometry.scale(-1, 1, 1); // look at the panorama from inside, not mirrored
  const sky = new THREE.Mesh(skyGeometry, new THREE.MeshBasicMaterial({ color: 0x5a7aa0, fog: false }));
  sky.visible = false;

  scene.add(floor, walls, sky);
  return { floor, walls, sky };
}

// ============================================================
// Textures (TextureLoader, sRGB, RepeatWrapping)
// ============================================================
// Puts the image maps on the floor, desk, case walls and sky. A texture
// that fails to load leaves the plain colour of its material.
// in:  ctx, room from makeRoom, settings (floorRepeat)
async function loadTextures({ THREE, scene, renderer }, room, settings) {
  const loader = new THREE.TextureLoader();
  const caseShell = [];
  scene.getObjectByName('case').traverse(o => o.material?.name === 'caseShell' && caseShell.push(o.material));
  const jobs = [
    { url: 'texture/floor.jpg', material: room.floor.material, repeat: settings.floorRepeat },
    { url: 'texture/wood.png', material: scene.getObjectByName('deskTop').material, repeat: 2, white: true },
    { url: 'texture/carbon.png', material: caseShell[0], white: true },
    { url: 'texture/room.jpg', material: room.sky.material, white: true },
  ];
  await Promise.allSettled(jobs.map(async ({ url, material, repeat, white }) => {
    const texture = await loader.loadAsync(asset(url));
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    if (repeat) {
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(repeat, repeat);
    }
    material.map = texture;
    if (white) material.color.set(0xffffff); // show the image's own colours
    material.needsUpdate = true;
  }));
}

// ============================================================
// Keyboard and mouse (OBJ + MTL)
// ============================================================
// Loads one model with its materials and lets every mesh cast and receive shadows.
// in:  THREE, name – file name without extension in public/models/peripherals/
// out: Group from OBJLoader
async function loadModel(THREE, name) {
  const dir = asset('models/peripherals/');
  const materials = await new MTLLoader().setPath(dir).loadAsync(`${name}.mtl`);
  materials.preload();
  const model = await new OBJLoader().setMaterials(materials).setPath(dir).loadAsync(`${name}.obj`);
  model.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
  });
  return model;
}

// Plain box with the model's footprint, shown when a model cannot be loaded.
// in:  THREE, w, h, d – size
// out: Mesh standing on y = 0
function placeholder(THREE, w, h, d) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: 0x1c1e22 }));
  mesh.geometry.translate(0, h / 2, 0);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

// Places the keyboard and mouse on the desk between the case and the viewer.
// in:  ctx
async function loadPeripherals({ THREE, scene }) {
  const items = [
    { name: 'keyboard', size: [3.0, 0.27, 1.4], pos: [-0.2, 0, 4.45], rot: 0.04 },
    { name: 'mouse', size: [0.64, 0.17, 1.12], pos: [2.2, 0, 4.5], rot: -0.12 },
  ];
  await Promise.all(items.map(async ({ name, size, pos, rot }) => {
    const model = await loadModel(THREE, name).catch(() => placeholder(THREE, ...size));
    model.position.set(...pos);
    model.rotation.y = rot;
    scene.add(model);
  }));
}

// ============================================================
// Case panel on a hinge (parent-child), animated with delta time
// ============================================================
// in:  ctx, settings.panelOpen – wanted state, changed by the GUI and the O key
function initCasePanel({ scene, on }, settings) {
  const hinge = scene.getObjectByName('casePanelHinge');
  hinge.rotation.z = settings.panelOpen ? PANEL_OPEN : 0;
  on('update', dt => {
    const target = settings.panelOpen ? PANEL_OPEN : 0;
    hinge.rotation.z += (target - hinge.rotation.z) * (1 - Math.exp(-dt * 5)); // frame-rate independent ease
  });
}

// ============================================================
// Keyboard: WASD / arrows move the view, O opens the case panel
// ============================================================
// True when a key press is meant for the 3D view: no dialog open,
// no modifier, focus not in a form field, button or the GUI.
// in:  e – KeyboardEvent
function keyForScene(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return false;
  if (document.querySelector('.overlay:not([hidden])')) return false;
  return !document.activeElement?.closest('input, textarea, select, button, [role="button"], [contenteditable="true"], .lil-gui');
}

// Held keys set a wanted velocity in the camera's ground plane; the real
// velocity follows it smoothly and moves the orbit target and the camera
// together by velocity × dt, so the speed does not depend on the frame rate.
// in:  ctx, settings (panelOpen)
function initKeyboard({ THREE, camera, controls, on }, settings) {
  const held = new Set();
  const velocity = new THREE.Vector3();
  const wish = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  const next = new THREE.Vector3();

  window.addEventListener('keydown', e => {
    if (!keyForScene(e)) return;
    if (PAN_KEYS[e.code]) {
      held.add(e.code);
      e.preventDefault(); // arrows would scroll the page
    } else if (e.code === 'KeyO' && !e.repeat) {
      settings.panelOpen = !settings.panelOpen;
    }
  });
  window.addEventListener('keyup', e => held.delete(e.code));
  window.addEventListener('blur', () => held.clear());

  on('update', dt => {
    camera.getWorldDirection(forward);
    forward.setY(0).normalize();
    right.crossVectors(forward, camera.up).normalize();
    wish.set(0, 0, 0);
    for (const code of held) wish.addScaledVector(right, PAN_KEYS[code][0]).addScaledVector(forward, PAN_KEYS[code][1]);
    if (wish.lengthSq() > 0) wish.setLength(PAN_SPEED);
    velocity.lerp(wish, 1 - Math.exp(-dt * 8));
    if (velocity.lengthSq() < 1e-6) return;

    const target = controls.target;
    next.copy(target).addScaledVector(velocity, dt);
    next.x = THREE.MathUtils.clamp(next.x, -PAN_LIMIT.x, PAN_LIMIT.x);
    next.z = THREE.MathUtils.clamp(next.z, PAN_LIMIT.zMin, PAN_LIMIT.zMax);
    next.sub(target); // the step that is left after clamping
    target.add(next);
    camera.position.add(next);
  });
}

// ============================================================
// GUI folder "Environment"
// ============================================================
// in:  ctx, settings, room from makeRoom, fog – the THREE.Fog instance
function initGui({ scene, gui }, settings, room, fog) {
  const applyFog = () => {
    scene.fog = settings.fog ? fog : null;
    fog.near = settings.fogNear;
    fog.far = settings.fogFar;
    fog.color.set(settings.fogColor);
    if (scene.background?.isColor) scene.background.set(settings.fogColor); // fog fades into the background
  };
  const folder = gui.addFolder('Environment');
  folder.add(settings, 'fog').name('Fog').onChange(applyFog);
  folder.add(settings, 'fogNear', 1, 60, 1).name('Fog near').onChange(applyFog);
  folder.add(settings, 'fogFar', 5, 100, 1).name('Fog far').onChange(applyFog);
  folder.addColor(settings, 'fogColor').name('Fog colour').onChange(applyFog);
  folder.add(settings, 'floorRepeat', 1, 16, 1).name('Floor repeat').onChange(v => room.floor.material.map?.repeat.set(v, v));
  folder.add(settings, 'showRoom').name('Room (off: sky)').onChange(v => {
    room.walls.visible = v;
    room.sky.visible = !v;
  });
  folder.add(settings, 'panelOpen').name('Open case panel [O]').listen();
}
