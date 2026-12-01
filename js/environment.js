/*
 * PC Builder 3D – environment.js
 * The workshop room around the desk: tiled floor, two-tone panelled
 * walls painted on a CanvasTexture, ceiling, a window and a door,
 * a sky panorama as the alternative backdrop, linear fog and the
 * image textures of the desk and the case.
 * Author:  Andrii Kolomiiets
 * Version: 3.0, 2026-12-01
 */
import { addMessages, t, onLangChange } from './i18n.js';

addMessages({
  en: {
    'env.title': 'Environment',
    'env.fog': 'Fog',
    'env.fogNear': 'Fog near',
    'env.fogFar': 'Fog far',
    'env.fogColor': 'Fog colour',
    'env.floorRepeat': 'Floor tiling',
    'env.room': 'Room (off: sky)',
    'env.wallUpper': 'Wall colour',
    'env.wallLower': 'Panelling colour',
    'env.trim': 'Trim colour',
    'env.ceiling': 'Ceiling colour',
  },
  sk: {
    'env.title': 'Prostredie',
    'env.fog': 'Hmla',
    'env.fogNear': 'Hmla od',
    'env.fogFar': 'Hmla do',
    'env.fogColor': 'Farba hmly',
    'env.floorRepeat': 'Dlaždice podlahy',
    'env.room': 'Steny (vyp.: obloha)',
    'env.wallUpper': 'Farba steny',
    'env.wallLower': 'Farba obkladu',
    'env.trim': 'Farba líšt',
    'env.ceiling': 'Farba stropu',
  },
});

// Inner size of the room (1 unit = 1 dm); square, so one texture fits all four
// walls. The desk stands near the back wall (−z).
export const ROOM = { minX: -20, maxX: 24, minZ: -12, maxZ: 32, floor: -7.5, ceiling: 22.5 };
const ROOM_W = ROOM.maxX - ROOM.minX;
const ROOM_H = ROOM.ceiling - ROOM.floor;
const PANEL_H = 11;    // height of the painted wood panelling
const RAIL_H = 0.45;   // rail that closes the panelling
const SKIRT_H = 1.1;   // skirting board
const BOARD_W = 1.6;   // width of one panelling board
const CEILING_GLOW = 0.5; // emissive share of the ceiling colour
const WINDOW = { w: 13, h: 10, x: 0, y: 5 };      // window on the back wall: size, centre x, bottom edge y
const WINDOW_VIEW = [0.4, 0.52, 0.2, 0.36];       // part of the sky panorama seen through it: u, v, width, height
const DOOR = { w: 9, h: 20.5, z: 21 };            // door on the right wall: size, centre z

// URL of a file in public/, also when the app is served from a sub-path
const asset = path => import.meta.env.BASE_URL + path;

// Names a lil-gui folder or controller from a text key and renames it
// whenever the language changes.
// in:  item – GUI folder or controller, key – i18n key
// out: item, for chaining
export function guiLabel(item, key) {
  const apply = () => (item.title ?? item.name).call(item, t(key));
  apply();
  onLangChange(apply);
  return item;
}

// ============================================================
// Entry point
// ============================================================
// in:  ctx – shared context from main.js
export function initEnvironment(ctx) {
  const settings = {
    fog: true, fogNear: 30, fogFar: 120, fogColor: '#d6cfc0',
    floorRepeat: 8, showRoom: true,
    wallUpper: '#efe5d3', wallLower: '#6f9a8c', trim: '#fbf7ee', ceiling: '#f6f1e6',
  };
  const room = makeRoom(ctx, settings);
  const fog = new ctx.THREE.Fog(settings.fogColor, settings.fogNear, settings.fogFar);

  loadTextures(ctx, room, settings);
  initGui(ctx, settings, room, fog);
}

// ============================================================
// Room: floor, walls + ceiling (Group "room"), sky sphere
// ============================================================
// The walls are the inside of one box; the sky sphere is the alternative
// backdrop when the room is hidden. lighting.js hangs its lamps into "room".
// in:  ctx, settings (wall colours)
// out: { floor, group, ceiling, glass /* materials */, sky, paint() } – already in
//      the scene; paint() redraws the walls, trim and door from the settings
function makeRoom({ THREE, scene, renderer }, settings) {
  const center = new THREE.Vector3((ROOM.minX + ROOM.maxX) / 2, 0, (ROOM.minZ + ROOM.maxZ) / 2);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_W), new THREE.MeshStandardMaterial({ color: 0xe9e3d8, roughness: 0.7 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.copy(center).setY(ROOM.floor);
  floor.receiveShadow = true;

  const canvas = Object.assign(document.createElement('canvas'), { width: 64, height: 1024 });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.repeat.x = Math.round(ROOM_W / BOARD_W); // one canvas width = one board
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const openings = makeOpenings(THREE, settings);
  const paint = () => {
    paintWall(canvas, settings);
    texture.needsUpdate = true;
    openings.trim.color.set(settings.trim);
    openings.door.color.set(settings.wallLower);
  };
  paint();

  const walls = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.92, side: THREE.BackSide });
  // the ceiling faces away from every light, so it glows a little by itself (stands in for bounced light)
  const ceiling = new THREE.MeshStandardMaterial({ color: settings.ceiling, emissive: settings.ceiling, emissiveIntensity: CEILING_GLOW, roughness: 0.95, side: THREE.BackSide });
  // BoxGeometry face order: +x, −x, +y (ceiling), −y (hidden under the floor), +z, −z
  const box = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W, ROOM_H + 0.05, ROOM_W), [walls, walls, ceiling, ceiling, walls, walls]);
  box.position.copy(center).setY(ROOM.floor + ROOM_H / 2 - 0.025); // bottom face just under the floor
  box.receiveShadow = true;
  const group = new THREE.Group();
  group.name = 'room';
  group.add(box, openings.group);

  const skyGeometry = new THREE.SphereGeometry(60, 48, 24);
  skyGeometry.scale(-1, 1, 1); // look at the panorama from inside, not mirrored
  const sky = new THREE.Mesh(skyGeometry, new THREE.MeshBasicMaterial({ color: 0x5a7aa0, fog: false }));
  sky.position.copy(center);
  sky.visible = false;

  scene.add(floor, group, sky);
  return { floor, group, ceiling, glass: openings.glass, sky, paint };
}

// Window above the desk and a door in the right wall, so the room is not a
// bare box. The window shows a piece of the sky panorama.
// in:  THREE, settings (trim colour)
// out: { group, trim, door, glass } – group of meshes and the materials of the
//      frames, the door leaf and the window pane
function makeOpenings(THREE, settings) {
  const group = new THREE.Group();
  const trim = new THREE.MeshStandardMaterial({ color: settings.trim, roughness: 0.6 });
  const door = new THREE.MeshStandardMaterial({ color: settings.wallLower, roughness: 0.6 });
  const glass = new THREE.MeshBasicMaterial({ color: 0xa9cdea });
  // Adds a box. in: w, h, d – size, x, y, z – centre, material – trim unless given
  function bar(w, h, d, x, y, z, material = trim) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    group.add(mesh);
  }

  const { w, h, x, y } = WINDOW;
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glass);
  pane.position.set(x, y + h / 2, ROOM.minZ + 0.03);
  const uv = pane.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, WINDOW_VIEW[0] + uv.getX(i) * WINDOW_VIEW[2], WINDOW_VIEW[1] + uv.getY(i) * WINDOW_VIEW[3]);
  group.add(pane);
  const zWall = ROOM.minZ + 0.15;
  for (const side of [-1, 1]) {
    bar(0.5, h + 1, 0.3, x + side * (w / 2 + 0.25), y + h / 2, zWall);   // jambs
    bar(w, 0.5, 0.3, x, y + h / 2 + side * (h / 2 + 0.25), zWall);       // head and bottom rail
  }
  bar(0.22, h, 0.2, x, y + h / 2, zWall);                                // glazing bars
  bar(w, 0.22, 0.2, x, y + h * 0.62, zWall);
  bar(w + 2, 0.3, 1, x, y - 0.65, ROOM.minZ + 0.5);                      // sill

  const xWall = ROOM.maxX - 0.1;
  bar(0.2, DOOR.h, DOOR.w, xWall, ROOM.floor + DOOR.h / 2, DOOR.z, door); // leaf, then the frame around it
  for (const side of [-1, 1]) bar(0.4, DOOR.h + 0.6, 0.6, xWall, ROOM.floor + DOOR.h / 2 + 0.3, DOOR.z + side * (DOOR.w / 2 + 0.3));
  bar(0.4, 0.6, DOOR.w, xWall, ROOM.floor + DOOR.h + 0.3, DOOR.z);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), new THREE.MeshStandardMaterial({ color: 0x8a7a5c, metalness: 0.8, roughness: 0.35 }));
  knob.position.set(xWall - 0.4, ROOM.floor + 10, DOOR.z - DOOR.w / 2 + 0.9);
  group.add(knob);
  return { group, trim, door, glass };
}

// Draws one board-wide strip of wall from the floor (canvas bottom) to the
// ceiling: skirting, grooved panelling, rail and the painted wall above it.
// in:  canvas, colors – { wallUpper, wallLower, trim } CSS colours
function paintWall(canvas, { wallUpper, wallLower, trim }) {
  const g = canvas.getContext('2d');
  const { width: w, height: h } = canvas;
  const y = height => Math.round(h * (1 - height / ROOM_H)); // canvas row of a height above the floor
  const shade = (from, to, alpha) => {                       // soft shadow fading from one height to another
    const gradient = g.createLinearGradient(0, y(from), 0, y(to));
    gradient.addColorStop(0, `rgba(40, 30, 20, ${alpha})`);
    gradient.addColorStop(1, 'rgba(40, 30, 20, 0)');
    g.fillStyle = gradient;
    g.fillRect(0, Math.min(y(from), y(to)), w, Math.abs(y(from) - y(to)));
  };

  g.fillStyle = wallUpper;
  g.fillRect(0, 0, w, h);
  shade(ROOM_H, ROOM_H - 5, 0.16);                // corner under the ceiling
  shade(PANEL_H + RAIL_H, PANEL_H + 2.5, 0.1);    // above the rail
  g.fillStyle = wallLower;
  g.fillRect(0, y(PANEL_H), w, h - y(PANEL_H));
  shade(PANEL_H, PANEL_H - 1.5, 0.22);            // under the rail
  shade(SKIRT_H, SKIRT_H + 2.5, 0.2);             // above the skirting
  g.fillStyle = 'rgba(20, 30, 28, 0.3)';
  g.fillRect(0, y(PANEL_H), 2, h - y(PANEL_H));   // groove between two boards
  g.fillStyle = 'rgba(255, 255, 255, 0.14)';
  g.fillRect(2, y(PANEL_H), 1, h - y(PANEL_H));   // lit edge of the next board
  g.fillStyle = trim;
  g.fillRect(0, y(PANEL_H + RAIL_H), w, y(PANEL_H) - y(PANEL_H + RAIL_H));
  g.fillRect(0, y(SKIRT_H), w, h - y(SKIRT_H));
}

// ============================================================
// Textures (TextureLoader, sRGB, RepeatWrapping)
// ============================================================
// Puts the image maps on the floor, desk top, case walls, sky and window.
// A texture that fails to load, or a model that is not there, leaves the
// plain colour.
// in:  ctx, room from makeRoom, settings (floorRepeat)
async function loadTextures({ THREE, scene, renderer }, room, settings) {
  const loader = new THREE.TextureLoader();
  let caseShell;
  scene.getObjectByName('case')?.traverse(o => o.material?.name === 'caseShell' && (caseShell = o.material));
  const jobs = [
    { url: 'texture/floor.jpg', materials: [room.floor.material], repeat: settings.floorRepeat },
    { url: 'texture/wood.png', materials: [scene.getObjectByName('deskTop')?.material], repeat: 2, white: true },
    { url: 'texture/carbon.png', materials: [caseShell], white: true },
    { url: 'texture/room.jpg', materials: [room.sky.material, room.glass], white: true },
  ];
  await Promise.allSettled(jobs.map(async ({ url, materials, repeat, white }) => {
    const texture = await loader.loadAsync(asset(url));
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    if (repeat) {
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(repeat, repeat);
    }
    for (const material of materials.filter(Boolean)) {
      material.map = texture;
      if (white) material.color.set(0xffffff); // show the image's own colours
      material.needsUpdate = true;
    }
  }));
}

// ============================================================
// GUI folder "Environment"
// ============================================================
// in:  ctx, settings, room from makeRoom, fog – the THREE.Fog instance
function initGui({ THREE, scene, gui }, settings, room, fog) {
  if (!scene.background?.isColor) scene.background = new THREE.Color();
  const applyFog = () => {
    scene.fog = settings.fog ? fog : null;
    fog.near = settings.fogNear;
    fog.far = settings.fogFar;
    fog.color.set(settings.fogColor);
    scene.background.set(settings.fogColor); // fog fades into the background
  };
  applyFog();

  const folder = guiLabel(gui.addFolder(''), 'env.title');
  guiLabel(folder.add(settings, 'fog'), 'env.fog').onChange(applyFog);
  guiLabel(folder.add(settings, 'fogNear', 1, 100, 1), 'env.fogNear').onChange(applyFog);
  guiLabel(folder.add(settings, 'fogFar', 5, 200, 1), 'env.fogFar').onChange(applyFog);
  guiLabel(folder.addColor(settings, 'fogColor'), 'env.fogColor').onChange(applyFog);
  guiLabel(folder.add(settings, 'floorRepeat', 1, 16, 1), 'env.floorRepeat').onChange(v => room.floor.material.map?.repeat.set(v, v));
  guiLabel(folder.add(settings, 'showRoom'), 'env.room').onChange(v => {
    room.group.visible = v;
    room.sky.visible = !v;
  });
  for (const key of ['wallUpper', 'wallLower', 'trim']) guiLabel(folder.addColor(settings, key), `env.${key}`).onChange(room.paint);
  guiLabel(folder.addColor(settings, 'ceiling'), 'env.ceiling').onChange(v => {
    room.ceiling.color.set(v);
    room.ceiling.emissive.set(v);
  });
  folder.close();
}
