/*
 * PC Builder 3D – environment.js
 * The small study around the desk: tiled floor, two-tone panelled
 * walls painted on a CanvasTexture, ceiling, mouldings, a door and
 * the things that make the room lived-in (shelf and bookcase with
 * books, cork board, pegboard, posters, a wall clock showing the
 * real time, rugs, chair, drawer cabinet, cardboard boxes, waste
 * bin, floor lamp, beanbag, coat hooks, plants), all built from
 * primitives and canvas textures. Also the sky panorama as the
 * alternative backdrop, linear fog and the image textures of the
 * floor, the desk and the case.
 * Author:  Andrii Kolomiiets
 * Version: 3.1, 2026-12-01
 */
import * as THREE from 'three';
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
    'env.room': 'Izba (vyp.: obloha)',
    'env.wallUpper': 'Farba steny',
    'env.wallLower': 'Farba obkladu',
    'env.trim': 'Farba líšt',
    'env.ceiling': 'Farba stropu',
  },
});

// Inner size of the room (1 unit = 1 dm): 3.4 m × 3.2 m, 2.6 m high. Desk and
// side table stand against the back wall (−z); the front wall is behind the viewer.
export const ROOM = { minX: -12, maxX: 22, minZ: -5.2, maxZ: 26.8, floor: -7.5, ceiling: 18.5 };
// Free spot on the back wall under the desk for the wall socket (steps.js puts the model and the cord there)
export const OUTLET = { pos: new THREE.Vector3(3.5, -3, ROOM.minZ), normal: new THREE.Vector3(0, 0, 1) };

const ROOM_W = ROOM.maxX - ROOM.minX;
const ROOM_D = ROOM.maxZ - ROOM.minZ;
const ROOM_H = ROOM.ceiling - ROOM.floor;
const PANEL_H = 8.8;      // height of the painted wood panelling (ends just above the desk top)
const RAIL_H = 0.45;      // rail that closes the panelling
const SKIRT_H = 1.1;      // skirting board
const TRIM_T = 0.14;      // how far rail and skirting stand out of the wall
const BOARD_W = 1.6;      // width of one panelling board
const DOOR = { w: 9, h: 20.5, z: 13.5, frame: 0.6 }; // door in the right wall: leaf size, centre z, frame width
const SHELF_Y = 5.4;      // top of the wall shelf above the desk
const BOOK_COLORS = [0x9b3d3d, 0x2f5d7c, 0xd9a441, 0x3f6f5a, 0x6b4a7a, 0xc96f3b, 0x2e3440, 0xe3d6bc];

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
    floorRepeat: 6, showRoom: true,
    wallUpper: '#efe5d3', wallLower: '#6f9a8c', trim: '#fbf7ee', ceiling: '#f6f1e6',
  };
  const room = makeRoom(ctx, settings);
  const fog = new THREE.Fog(settings.fogColor, settings.fogNear, settings.fogFar);

  loadTextures(ctx, room, settings);
  initGui(ctx, settings, room, fog);
  ctx.on('update', room.tick);
}

// ============================================================
// Helpers: materials, meshes, canvas textures, random numbers
// ============================================================
// Every lit surface is a MeshStandardMaterial (lighting.js swaps the model of those)
// in:  color, opts – further material parameters
function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...opts });
}

// Mesh that casts and receives shadows. in: geometry, material, x, y, z – centre
function solid(geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Box whose bottom face sits at y; material may be an array of 6
function box(w, h, d, material, x = 0, y = 0, z = 0) {
  return solid(new THREE.BoxGeometry(w, h, d), material, x, y + h / 2, z);
}

// Upright cylinder whose bottom face sits at y
function cyl(rTop, rBottom, h, material, x = 0, y = 0, z = 0, segments = 20) {
  return solid(new THREE.CylinderGeometry(rTop, rBottom, h, segments), material, x, y + h / 2, z);
}

// Six box-face materials: `base` everywhere except the faces listed in `special`.
// BoxGeometry face order: 0 +x, 1 −x, 2 +y, 3 −y, 4 +z, 5 −z
function faceMats(base, special) {
  return Array.from({ length: 6 }, (_, i) => special[i] ?? base);
}

// Repeatable random numbers 0..1, so the room looks the same on every run
// in:  seed – integer; out: () => number
function seeded(seed) {
  let a = seed;
  return () => (a = (a * 1664525 + 1013904223) >>> 0) / 4294967296;
}

// Texture painted once on a canvas.
// in:  w, h – canvas size in px, paint(g, w, h) – draws on the 2D context
function canvasTexture(w, h, paint) {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  paint(canvas.getContext('2d'), w, h);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// Small light and dark dots: paper fibres, cork grains, wool
// in:  g – 2D context, w, h – area, rand, count, light, dark – CSS colours
function speckle(g, w, h, rand, count, light, dark) {
  for (let i = 0; i < count; i++) {
    g.fillStyle = rand() < 0.5 ? light : dark;
    g.fillRect(rand() * w, rand() * h, 1 + rand() * 3, 1 + rand() * 3);
  }
}

// Puts an object that was built facing +z with its back at z = 0 onto a wall.
// in:  object, wall – 'back' | 'front' | 'left' | 'right',
//      along – x (back, front) or z (left, right) of its origin, y – height of its origin
// out: object
function hang(object, wall, along, y) {
  const [x, z, turn] = {
    back: [along, ROOM.minZ, 0], front: [along, ROOM.maxZ, Math.PI],
    left: [ROOM.minX, along, Math.PI / 2], right: [ROOM.maxX, along, -Math.PI / 2],
  }[wall];
  object.position.set(x, y, z);
  object.rotation.y = turn;
  return object;
}

// ============================================================
// Room: floor, walls + ceiling + furnishing (Group "room"), sky sphere
// ============================================================
// The walls are the inside of one box, so a wall seen from behind is culled
// and never blocks the view; the ceiling is a plane of its own. The sky sphere
// is the alternative backdrop when the room is hidden. lighting.js hangs its
// lamps into "room".
// in:  ctx, settings (wall colours)
// out: { floor, group, ceiling /* material */, sky, paint(), tick() } – already in the scene;
//      paint() redraws walls, trim and door from the settings, tick() keeps the clock right
function makeRoom({ scene, renderer }, settings) {
  const center = new THREE.Vector3((ROOM.minX + ROOM.maxX) / 2, 0, (ROOM.minZ + ROOM.maxZ) / 2);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), mat(0xe9e3d8, { roughness: 0.7 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.copy(center).setY(ROOM.floor);
  floor.receiveShadow = true;

  const canvas = Object.assign(document.createElement('canvas'), { width: 64, height: 1024 });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const trim = mat(settings.trim, { roughness: 0.6 });
  const doorPaint = mat(settings.wallLower, { roughness: 0.6, map: canvasTexture(256, 512, paintDoor) });
  const paint = () => {
    paintWall(canvas, settings);
    texture.needsUpdate = true;
    trim.color.set(settings.trim);
    doorPaint.color.set(settings.wallLower);
  };
  paint();

  // BoxGeometry face order: +x, −x, +y, −y, +z, −z, each with 4 vertices and 6 indices
  const shell = new THREE.BoxGeometry(ROOM_W, ROOM_H, ROOM_D);
  shell.setIndex(Array.from(shell.index.array).filter((_, i) => i < 12 || i >= 24)); // the four walls only
  shell.clearGroups();
  const uv = shell.attributes.uv; // one texture width is one panelling board: repeat it along every wall
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * Math.round((i < 8 ? ROOM_D : ROOM_W) / BOARD_W));
  const walling = new THREE.Mesh(shell, mat(0xffffff, { map: texture, roughness: 0.92, side: THREE.BackSide }));
  walling.position.copy(center).setY(ROOM.floor + ROOM_H / 2);
  walling.receiveShadow = true;

  // The ceiling is not lit: the bulb hanging right under it would burn a white disc into
  // it, and every other light shines away from it
  const ceiling = new THREE.MeshBasicMaterial({ color: settings.ceiling });
  const lid = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), ceiling);
  lid.rotation.x = Math.PI / 2; // faces down
  lid.position.copy(center).setY(ROOM.ceiling);

  const furnishing = makeFurnishing(trim, doorPaint);
  const group = new THREE.Group();
  group.name = 'room';
  group.add(walling, lid, furnishing.group);

  const skyGeometry = new THREE.SphereGeometry(60, 48, 24);
  skyGeometry.scale(-1, 1, 1); // look at the panorama from inside, not mirrored
  const sky = new THREE.Mesh(skyGeometry, new THREE.MeshBasicMaterial({ color: 0x5a7aa0, fog: false }));
  sky.position.copy(center);
  sky.visible = false;

  scene.add(floor, group, sky);
  return { floor, group, ceiling, sky, paint, tick: furnishing.tick };
}

// Draws one board-wide strip of wall from the floor (canvas bottom) to the
// ceiling: grooved panelling below, painted wall above, soft shadows where
// the mouldings and the ceiling meet the wall.
// in:  canvas, colors – { wallUpper, wallLower } CSS colours
function paintWall(canvas, { wallUpper, wallLower }) {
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
  shade(PANEL_H + RAIL_H, PANEL_H + 2, 0.1);      // above the rail
  g.fillStyle = wallLower;
  g.fillRect(0, y(PANEL_H), w, h - y(PANEL_H));
  shade(PANEL_H, PANEL_H - 1.5, 0.22);            // under the rail
  shade(SKIRT_H, SKIRT_H + 2.5, 0.2);             // above the skirting
  g.fillStyle = 'rgba(20, 30, 28, 0.3)';
  g.fillRect(0, y(PANEL_H), 2, h - y(PANEL_H));   // groove between two boards
  g.fillStyle = 'rgba(255, 255, 255, 0.14)';
  g.fillRect(2, y(PANEL_H), 1, h - y(PANEL_H));   // lit edge of the next board
}

// ============================================================
// Furnishing: where everything stands or hangs
// ============================================================
// in:  trim – material of mouldings and door frame, doorPaint – material of the door leaf
// out: { group, tick() } – tick() moves the clock hands when the minute changes
function makeFurnishing(trim, doorPaint) {
  const group = new THREE.Group();
  const rand = seeded(7);
  const wood = mat(0x9a6b3f, { roughness: 0.7 });
  const steel = mat(0x8d9299, { metalness: 0.6, roughness: 0.4 });
  const black = mat(0x1d1f23, { roughness: 0.6 });
  const books = bookMaterials();
  const { minX, maxX, minZ, maxZ, floor } = ROOM;

  group.add(makeMoulding(SKIRT_H, 0, trim), makeMoulding(RAIL_H, PANEL_H, trim));
  group.add(hang(makeDoor(doorPaint, trim, steel), 'right', DOOR.z, floor));
  group.add(hang(makeSwitch(trim), 'right', DOOR.z - DOOR.w / 2 - 1.6, floor + 11.5));

  // back wall, left to right: poster, shelf over a cork board, clock, pegboard, two posters
  group.add(hang(makeFramed(canvasTexture(512, 704, (g, w, h) => paintSunset(g, w, h, seeded(3))), 3.2, 4.4, black), 'back', -9.4, 6.4));
  const shelf = makeShelf(6.6, wood, black);
  const row = makeBookRow(8, rand, books);
  row.position.set(-3.1, 0, 0.8);
  const stack = makeBookStack(3, rand, books);
  stack.position.set(1.3, 0, 0.8);
  const herb = makePlant(0.36, 7, 1.5, rand, 0xe8e2d6);
  herb.position.set(2.85, 0, 0.8);
  shelf.add(row, stack, herb);
  group.add(hang(shelf, 'back', -3.4, SHELF_Y));
  group.add(hang(makeFramed(canvasTexture(680, 460, paintCork), 3.4, 2.3, wood), 'back', -3.4, 3.35));
  const clock = makeClock(1, black);
  group.add(hang(clock.group, 'back', 1.3, 8.4));
  group.add(hang(makePegboard(4, 3.6, wood, steel, black), 'back', 4.2, 4));
  group.add(hang(makeFramed(canvasTexture(672, 464, paintBlueprint), 4.2, 2.9, black), 'back', 10.2, 4.5));
  group.add(hang(makeFramed(canvasTexture(576, 800, (g, w, h) => paintShapes(g, w, h, seeded(11))), 3.6, 5, wood), 'back', 17.2, 6));

  // left wall: plant in the corner, chair pushed aside, drawer cabinet under a poster
  const palm = makePlant(1, 9, 8.5, rand, 0xc4673f);
  palm.position.set(minX + 1.9, floor, minZ + 1.9);
  const chair = makeChair(black, steel);
  chair.position.set(-9.2, floor, 1.6);
  chair.rotation.y = 0.4;
  const cabinet = makeCabinet(wood, steel);
  const pile = makeBookStack(2, rand, books);
  pile.position.set(-1.6, 7.2, 1.7);
  const fern = makePlant(0.5, 6, 1.9, rand, 0x3d5a80);
  fern.position.set(1.7, 7.2, 1.6);
  cabinet.add(pile, fern);
  group.add(palm, chair, hang(cabinet, 'left', 10, floor));
  group.add(hang(makeFramed(canvasTexture(800, 544, (g, w, h) => paintShapes(g, w, h, seeded(29))), 5, 3.4, black), 'left', 10, 6.2));

  // right wall and its back corner: small picture, cardboard boxes, waste bin; coat hooks past the door
  group.add(hang(makeFramed(canvasTexture(352, 480, (g, w, h) => paintShapes(g, w, h, seeded(17))), 2.2, 3, wood), 'right', 3.2, 6));
  group.add(hang(makeCoatHooks(wood, steel), 'right', 22.4, 8.6));
  const cardboard = faceMats(cartonMaterial(false), { 2: cartonMaterial(true) });
  for (const [w, h, d, x, y, z, turn] of [[3.4, 2.6, 3, 19.9, 0, -3.4, 0.06], [2.4, 1.8, 2.2, 19.7, 2.6, -3.5, -0.25], [2.6, 2.2, 2.4, 17, 0, -3.6, 0.3]]) {
    const carton = box(w, h, d, cardboard);
    carton.position.set(x, floor + y, z);
    carton.rotation.y = turn;
    group.add(carton);
  }
  const bin = makeBin(rand);
  bin.position.set(14.1, floor, -3.8);
  group.add(bin);

  // front wall (behind the viewer): low bookcase under a picture, floor lamp and beanbag in the corners
  const bookcase = makeBookcase(rand, books);
  const tall = makePlant(0.45, 7, 2.6, rand, 0xe8e2d6);
  tall.position.set(-3.3, 6.6, 1.3);
  const heap = makeBookStack(4, rand, books);
  heap.position.set(2.6, 6.6, 1.3);
  bookcase.add(tall, heap);
  group.add(hang(bookcase, 'front', 4, floor));
  group.add(hang(makeFramed(canvasTexture(896, 560, (g, w, h) => paintSunset(g, w, h, seeded(41))), 7, 4.4, wood), 'front', 4, 5.4));
  const lamp = makeFloorLamp(black);
  lamp.position.set(minX + 2.2, floor, maxZ - 2.2);
  const beanbag = solid(new THREE.SphereGeometry(2.7, 24, 16), mat(0xd9a441, { roughness: 0.95 }), maxX - 3.6, floor + 1.5, maxZ - 3.6);
  beanbag.scale.y = 0.62;
  group.add(lamp, beanbag);

  // rugs: a woven one under the desk, a round one in the middle of the room
  const rug = box(10, 0.07, 12, faceMats(mat(0x8f3f2e), { 2: mat(0xffffff, { map: canvasTexture(512, 614, paintRug), roughness: 0.95 }) }), 0, floor, 3.4);
  const wool = mat(0xffffff, { map: canvasTexture(512, 512, paintRoundRug), roughness: 0.95 });
  const round = cyl(4.6, 4.6, 0.06, [mat(0xe6dcc6), wool, wool], 7, floor, 16.5, 48);
  rug.castShadow = round.castShadow = false;
  group.add(rug, round);

  let shown = -1; // minute the clock shows
  const tick = () => {
    const minute = Math.floor(Date.now() / 60000);
    if (minute === shown) return;
    shown = minute;
    clock.set(new Date());
  };
  tick();
  return { group, tick };
}

// ============================================================
// Mouldings, door, light switch
// ============================================================
// A moulding running around the room, left out across the doorway.
// in:  h – its height, y – height of its bottom above the floor, material
// out: Group
function makeMoulding(h, y, material) {
  const g = new THREE.Group();
  const { minX, maxX, minZ, maxZ, floor } = ROOM;
  const [cx, cz] = [(minX + maxX) / 2, (minZ + maxZ) / 2];
  const gap = [DOOR.z - DOOR.w / 2 - DOOR.frame, DOOR.z + DOOR.w / 2 + DOOR.frame]; // z range of the door with its frame
  g.add(
    box(ROOM_W, h, TRIM_T, material, cx, floor + y, minZ + TRIM_T / 2),
    box(ROOM_W, h, TRIM_T, material, cx, floor + y, maxZ - TRIM_T / 2),
    box(TRIM_T, h, ROOM_D, material, minX + TRIM_T / 2, floor + y, cz),
    box(TRIM_T, h, gap[0] - minZ, material, maxX - TRIM_T / 2, floor + y, (minZ + gap[0]) / 2),
    box(TRIM_T, h, maxZ - gap[1], material, maxX - TRIM_T / 2, floor + y, (gap[1] + maxZ) / 2),
  );
  return g;
}

// Door leaf texture, white so the material colour tints it: two sunk panels
// in:  g – 2D context, w, h – canvas size
function paintDoor(g, w, h) {
  g.fillStyle = '#fff';
  g.fillRect(0, 0, w, h);
  for (const [top, bottom] of [[0.06, 0.56], [0.62, 0.94]]) {
    const [x, y, pw, ph] = [w * 0.14, h * top, w * 0.72, h * (bottom - top)];
    g.fillStyle = '#e4e4e4';
    g.fillRect(x, y, pw, ph);
    g.fillStyle = 'rgba(0, 0, 0, 0.3)';   // shaded upper and left edge of the sunk panel
    g.fillRect(x, y, pw, 5);
    g.fillRect(x, y, 5, ph);
    g.fillStyle = 'rgba(255, 255, 255, 0.9)';
    g.fillRect(x, y + ph - 4, pw, 4);
    g.fillRect(x + pw - 4, y, 4, ph);
  }
}

// Door with frame and lever handle, facing +z, origin on the floor in the middle of the leaf.
// in:  paint – leaf material, trim – frame material, steel – handle material
// out: Group
function makeDoor(paint, trim, steel) {
  const g = new THREE.Group();
  const { w, h, frame } = DOOR;
  g.add(box(w, h, 0.2, paint, 0, 0, 0.1), box(w + 2 * frame, frame, 0.4, trim, 0, h, 0.2));
  for (const side of [-1, 1]) g.add(box(frame, h, 0.4, trim, side * (w + frame) / 2, 0, 0.2));
  const rose = cyl(0.22, 0.22, 0.1, steel, -w / 2 + 0.8, 10.2, 0.25, 16);
  rose.rotation.x = Math.PI / 2;
  g.add(rose, box(1.1, 0.14, 0.14, steel, -w / 2 + 1.25, 10.25, 0.38));
  return g;
}

// Light switch plate with its rocker, facing +z, origin in its centre
// in:  plastic – material; out: Group
function makeSwitch(plastic) {
  const g = new THREE.Group();
  g.add(box(0.85, 0.85, 0.08, plastic, 0, -0.425, 0.04), box(0.36, 0.5, 0.05, plastic, 0, -0.25, 0.1));
  return g;
}

// ============================================================
// Pictures on the walls: frame + painted canvas
// ============================================================
// Framed picture facing +z, origin in its centre on the wall.
// in:  texture, w, h – picture size, frame – frame material, border – frame width
// out: Group
function makeFramed(texture, w, h, frame, border = 0.14) {
  const g = new THREE.Group();
  g.add(box(w + 2 * border, h + 2 * border, 0.12, frame, 0, -h / 2 - border, 0.06));
  g.add(solid(new THREE.PlaneGeometry(w, h), mat(0xffffff, { map: texture }), 0, 0, 0.13));
  return g;
}

// Poster: evening sky, low sun and rows of mountain ridges
// in:  g – 2D context, w, h – canvas size, rand
function paintSunset(g, w, h, rand) {
  const sky = g.createLinearGradient(0, 0, 0, h * 0.8);
  [[0, '#2d3561'], [0.45, '#c05c7e'], [0.8, '#f3826f'], [1, '#ffb961']].forEach(stop => sky.addColorStop(...stop));
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffe9b0';
  g.beginPath();
  g.arc(w * (0.3 + rand() * 0.4), h * 0.5, w * 0.12, 0, Math.PI * 2);
  g.fill();
  ['#6a5a94', '#4a437a', '#2f2d59', '#191a33'].forEach((color, i) => {
    const base = h * (0.56 + i * 0.11);
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, h);
    for (let x = 0; x <= 10; x++) g.lineTo((x / 10) * w, base - rand() * h * 0.11);
    g.lineTo(w, h);
    g.fill();
  });
}

// Poster: blueprint of a processor in its socket with dimension lines
// in:  g – 2D context, w, h – canvas size
function paintBlueprint(g, w, h) {
  g.fillStyle = '#1f4e79';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  g.lineWidth = 1;
  for (let x = 0; x < w; x += 24) g.strokeRect(x, -1, 24, h + 2);
  for (let y = 0; y < h; y += 24) g.strokeRect(-1, y, w + 2, 24);

  const [cx, cy, s] = [w * 0.4, h * 0.5, h * 0.3]; // chip centre and half size
  g.strokeStyle = g.fillStyle = '#eaf2fb';
  g.lineWidth = 3;
  g.strokeRect(cx - s, cy - s, 2 * s, 2 * s);
  g.strokeRect(cx - s * 0.62, cy - s * 0.62, 1.24 * s, 1.24 * s);
  g.beginPath();
  g.moveTo(cx - s, cy + s * 0.72); // cut corner that marks pin 1
  g.lineTo(cx - s * 0.72, cy + s);
  g.stroke();
  for (let i = -5; i <= 5; i++) { // pins on all four sides
    const o = (i / 5) * s * 0.86;
    for (const side of [-1, 1]) {
      g.fillRect(cx + o - 3, cy + side * (s + 12) - 8, 6, 16);
      g.fillRect(cx + side * (s + 12) - 8, cy + o - 3, 16, 6);
    }
  }
  g.lineWidth = 1.5;
  g.font = `${Math.round(h * 0.045)}px Consolas, monospace`;
  g.textAlign = 'center';
  // dimension line with end ticks and its measure. in: x1, y1, x2, y2, label
  const measure = (x1, y1, x2, y2, label) => {
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
    for (const [x, y] of [[x1, y1], [x2, y2]]) g.fillRect(x - 3, y - 3, 6, 6);
    g.fillText(label, (x1 + x2) / 2 + (x1 === x2 ? h * 0.08 : 0), (y1 + y2) / 2 - (y1 === y2 ? 8 : 0));
  };
  measure(cx - s, cy - s - 40, cx + s, cy - s - 40, '40.0');
  measure(cx + s + 44, cy - s, cx + s + 44, cy + s, '40.0');
  const [tx, ty] = [w * 0.8, cy + s * 0.5]; // side view of the chip, lower right
  g.strokeRect(tx - 60, ty - 14, 120, 14);
  g.strokeRect(tx - 44, ty - 34, 88, 20);
  for (let x = -54; x <= 54; x += 12) g.fillRect(tx + x - 1, ty, 2, 12);
  measure(tx - 60, ty + 44, tx + 60, ty + 44, '4.4');
}

// Poster: circles, arcs and bars in the colours of the room
// in:  g – 2D context, w, h – canvas size, rand
function paintShapes(g, w, h, rand) {
  const colors = ['#2f5d62', '#d9a441', '#c96f3b', '#1f2a44', '#6f9a8c'];
  const pick = () => colors[Math.floor(rand() * colors.length)];
  g.fillStyle = '#f1e9d6';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 7; i++) {
    const [x, y, r] = [w * (0.15 + rand() * 0.7), h * (0.15 + rand() * 0.7), Math.min(w, h) * (0.08 + rand() * 0.2)];
    g.fillStyle = g.strokeStyle = pick();
    g.beginPath();
    if (i % 3 === 0) {
      g.arc(x, y, r, 0, Math.PI * 2);           // disc
      g.fill();
    } else if (i % 3 === 1) {
      g.arc(x, y, r, Math.PI, Math.PI * 2);     // half disc
      g.fill();
    } else {
      g.fillRect(x - r, y - r * 0.2, 2 * r, r * 0.4); // bar
      g.lineWidth = 5;
      g.arc(x, y, r * 1.2, 0, Math.PI * 0.5);   // quarter ring around it
      g.stroke();
    }
  }
}

// ============================================================
// Wall shelf, books, plants
// ============================================================
// Materials of the books: page edges plus a cover and a banded spine per colour
// out: { pages, covers: [{ cover, spine }] }
function bookMaterials() {
  const bands = canvasTexture(32, 128, (g, w, h) => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255, 220, 150, 0.9)';
    for (const y of [14, 20, 106]) g.fillRect(0, y, w, 3);
    g.fillStyle = 'rgba(0, 0, 0, 0.45)';
    g.fillRect(4, 34, w - 8, 30); // title block
  });
  return {
    pages: mat(0xf2ead8),
    covers: BOOK_COLORS.map(color => ({ cover: mat(color, { roughness: 0.6 }), spine: mat(color, { roughness: 0.6, map: bands }) })),
  };
}

// One book standing on y = 0, spine to +z.
// in:  w – thickness, h, d, rand, materials – from bookMaterials
// out: Mesh, its centre at x = 0, z = 0
function makeBook(w, h, d, rand, { pages, covers }) {
  const { cover, spine } = covers[Math.floor(rand() * covers.length)];
  return box(w, h, d, faceMats(cover, { 2: pages, 4: spine, 5: pages }));
}

// Row of books standing on y = 0 from x = 0 to the right; the last one leans on the others.
// in:  count, rand, materials – from bookMaterials
// out: Group
function makeBookRow(count, rand, materials) {
  const g = new THREE.Group();
  let x = 0;
  for (let i = 0; i < count; i++) {
    const [w, h] = [0.24 + rand() * 0.2, 1.6 + rand() * 0.7];
    const book = makeBook(w, h, 1.1 + rand() * 0.2, rand, materials);
    book.position.x = w / 2;
    const pivot = new THREE.Group(); // bottom left edge of the book
    pivot.add(book);
    pivot.position.x = x;
    if (i === count - 1) {
      pivot.rotation.z = 0.24;
      pivot.position.x += h * Math.sin(0.24);
    }
    g.add(pivot);
    x += w + 0.01;
  }
  return g;
}

// Books lying on each other, a little askew, centred on the origin on y = 0.
// in:  count, rand, materials – from bookMaterials
// out: Group
function makeBookStack(count, rand, materials) {
  const g = new THREE.Group();
  let y = 0;
  for (let i = 0; i < count; i++) {
    const w = 0.24 + rand() * 0.14;
    const book = makeBook(w, 1.7 + rand() * 0.3, 1.2, rand, materials);
    book.rotation.set(0, 0, Math.PI / 2); // lying on its cover
    const lying = new THREE.Group();
    lying.add(book);
    book.position.set(0, w / 2, 0);
    lying.position.y = y;
    lying.rotation.y = (rand() - 0.5) * 0.5;
    g.add(lying);
    y += w;
  }
  return g;
}

// Shelf board on two braced brackets, facing +z, origin on the wall in the middle of its top.
// in:  length, wood – board material, metal – bracket material
// out: Group; things standing on it are added at y = 0
function makeShelf(length, wood, metal) {
  const g = new THREE.Group();
  const depth = 1.6;
  g.add(box(length, 0.2, depth, wood, 0, -0.2, depth / 2));
  for (const x of [-length / 2 + 0.5, length / 2 - 0.5]) {
    const brace = solid(new THREE.BoxGeometry(0.1, 0.1, 1.6), metal, x, -0.85, 0.65);
    brace.rotation.x = -Math.PI / 4;
    g.add(box(0.12, 1.3, 0.12, metal, x, -1.5, 0.06), box(0.12, 0.12, depth - 0.3, metal, x, -0.32, (depth - 0.3) / 2), brace);
  }
  return g;
}

// Snake plant: a pot standing on y = 0 with upright pointed leaves.
// in:  r – pot radius, leaves – how many, height – of the longest leaf, rand, potColor
// out: Group
function makePlant(r, leaves, height, rand, potColor) {
  const g = new THREE.Group();
  const potH = r * 1.5;
  g.add(cyl(r, r * 0.78, potH, mat(potColor, { roughness: 0.55 })), cyl(r * 0.9, r * 0.9, 0.04, mat(0x3b2f26), 0, potH - 0.03));
  const greens = [mat(0x3d7a4a, { flatShading: true }), mat(0x2f6240, { flatShading: true })];
  for (let i = 0; i < leaves; i++) {
    const h = height * (0.55 + 0.45 * rand());
    const blade = solid(new THREE.ConeGeometry(r * 0.3, h, 4), greens[i % 2], 0, h / 2, 0);
    blade.scale.z = 0.25; // a flat blade
    const base = new THREE.Group(); // where the leaf leaves the soil
    const turn = (i / leaves) * Math.PI * 2 + rand();
    base.position.set(Math.cos(turn) * r * 0.4, potH - 0.05, Math.sin(turn) * r * 0.4);
    base.rotation.set(0, -turn, -(0.08 + rand() * 0.22)); // leans outwards
    base.add(blade);
    g.add(base);
  }
  return g;
}

// Low open bookcase with two rows of books, facing +z, origin on the floor in the middle of its back.
// in:  rand, materials – from bookMaterials
// out: Group; its top is at y = 6.6
function makeBookcase(rand, materials) {
  const g = new THREE.Group();
  const [w, h, d, t] = [9, 6.6, 2.6, 0.25]; // size and board thickness
  const white = mat(0xf1ece0, { roughness: 0.6 });
  g.add(box(w, h, 0.1, white, 0, 0, 0.05));
  for (const side of [-1, 1]) g.add(box(t, h, d, white, side * (w - t) / 2, 0, d / 2));
  for (const [y, count] of [[0.3, 13], [(h - t + 0.3) / 2, 17]]) { // board under each row and how many books stand on it
    const row = makeBookRow(count, rand, materials);
    row.position.set(-w / 2 + t + 0.05, y + t, d - 0.8);
    g.add(box(w - 2 * t, t, d, white, 0, y, d / 2), row);
  }
  g.add(box(w, t, d, white, 0, h - t, d / 2), box(w - 2 * t, 0.3, 0.2, white, 0, 0, d - 0.3)); // top and plinth
  return g;
}

// Floor lamp standing on y = 0: round base, pole and a glowing drum shade (it gives no light of its own).
// in:  metal – material of base and pole
// out: Group
function makeFloorLamp(metal) {
  const g = new THREE.Group();
  const shade = mat(0xefe2c4, { emissive: 0xffdca0, emissiveIntensity: 0.55, roughness: 0.9, side: THREE.DoubleSide });
  g.add(cyl(1.1, 1.2, 0.2, metal), cyl(0.07, 0.07, 13.6, metal, 0, 0.2, 0, 10));
  g.add(solid(new THREE.CylinderGeometry(1.2, 1.5, 2.2, 28, 1, true), shade, 0, 13.6, 0));
  return g;
}

// Rail with pegs carrying a jacket and a cloth bag, facing +z, origin on the wall in the middle of the rail.
// in:  wood – rail material, steel – peg material
// out: Group
function makeCoatHooks(wood, steel) {
  const g = new THREE.Group();
  g.add(box(5, 0.6, 0.16, wood, 0, -0.3, 0.08));
  for (const x of [-1.8, -0.6, 0.6, 1.8]) {
    const peg = cyl(0.07, 0.07, 0.5, steel, x, -0.25, 0.4, 10);
    peg.rotation.x = Math.PI / 2;
    g.add(peg);
  }
  const cloth = mat(0x34506b, { roughness: 0.95 });
  const jacket = new THREE.Group(); // hangs from the second peg by its collar
  jacket.position.set(-0.6, -0.1, 0.4);
  jacket.add(box(2.4, 4.6, 0.5, cloth, 0, -4.9, 0), box(1.1, 0.5, 0.56, cloth, 0, -0.4, 0));
  for (const side of [-1, 1]) {
    const sleeve = box(0.75, 4, 0.46, cloth, side * 1.55, -4.5, 0);
    sleeve.rotation.z = side * 0.09;
    jacket.add(sleeve);
  }
  const canvas = mat(0xd8c7a3, { roughness: 0.95 });
  const strap = solid(new THREE.TorusGeometry(0.75, 0.05, 8, 20, Math.PI), canvas, 1.8, -1.9, 0.42);
  g.add(jacket, strap, box(2, 2.4, 0.4, canvas, 1.8, -4.3, 0.42));
  return g;
}

// ============================================================
// Cork board, pegboard, clock
// ============================================================
// Cork board with pinned things: this month's calendar with today marked,
// sticky notes, a sketch and a photo. No words, so nothing to translate.
// in:  g – 2D context, w, h – canvas size
function paintCork(g, w, h) {
  const rand = seeded(5);
  g.fillStyle = '#b98654';
  g.fillRect(0, 0, w, h);
  speckle(g, w, h, rand, 4000, 'rgba(226, 180, 124, 0.5)', 'rgba(110, 72, 38, 0.5)');

  // A pinned sheet. in: x, y – top left, sw, sh – size, color, tilt – radians, draw(g) – content in sheet coordinates
  const sheet = (x, y, sw, sh, color, tilt, draw) => {
    g.save();
    g.translate(x + sw / 2, y + sh / 2);
    g.rotate(tilt);
    g.translate(-sw / 2, -sh / 2);
    g.fillStyle = 'rgba(40, 25, 10, 0.35)';
    g.fillRect(4, 5, sw, sh);
    g.fillStyle = color;
    g.fillRect(0, 0, sw, sh);
    draw();
    g.fillStyle = '#c0392b'; // pin
    g.beginPath();
    g.arc(sw / 2, 12, 7, 0, Math.PI * 2);
    g.fill();
    g.restore();
  };
  // Handwriting stand-in: wavy lines. in: x, y – start, lw – length, lines – how many
  const scribble = (x, y, lw, lines) => {
    g.strokeStyle = 'rgba(40, 40, 60, 0.75)';
    g.lineWidth = 2.5;
    for (let i = 0; i < lines; i++) {
      g.beginPath();
      for (let k = 0; k <= 12; k++) g.lineTo(x + (k / 12) * lw * (i === lines - 1 ? 0.6 : 1), y + i * 18 + Math.sin(k * 1.7 + i) * 3);
      g.stroke();
    }
  };

  const today = new Date();
  const first = (new Date(today.getFullYear(), today.getMonth(), 1).getDay() + 6) % 7; // weekday of the 1st, Monday = 0
  const days = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  sheet(28, 30, 210, 230, '#fbfaf5', -0.02, () => {
    g.fillStyle = '#c0392b';
    g.fillRect(0, 0, 210, 46);
    g.fillStyle = '#fff';
    g.font = 'bold 26px Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(`${today.getMonth() + 1} / ${today.getFullYear()}`, 105, 28);
    g.font = '17px Arial, sans-serif';
    for (let day = 1; day <= days; day++) {
      const [col, line] = [(first + day - 1) % 7, Math.floor((first + day - 1) / 7)];
      const [x, y] = [21 + col * 28, 68 + line * 28];
      if (day === today.getDate()) {
        g.strokeStyle = '#c0392b';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(x, y, 12, 0, Math.PI * 2);
        g.stroke();
      }
      g.fillStyle = col > 4 ? '#c0392b' : '#333';
      g.fillText(day, x, y + 1);
    }
  });
  sheet(270, 26, 120, 120, '#f7dc6f', 0.06, () => scribble(16, 40, 88, 4));
  sheet(410, 44, 120, 120, '#f5b7b1', -0.08, () => scribble(16, 40, 88, 3));
  sheet(548, 30, 110, 110, '#aed6f1', 0.04, () => scribble(14, 38, 82, 4));
  sheet(262, 180, 190, 240, '#fbfaf5', 0.03, () => { // sketch of the case with the board in it
    g.strokeStyle = '#34495e';
    g.lineWidth = 3;
    g.strokeRect(30, 40, 130, 150);
    g.strokeRect(50, 58, 74, 96);
    g.strokeRect(66, 72, 26, 26);
    for (let i = 0; i < 4; i++) g.strokeRect(102 + i * 5, 68, 1, 40);
    scribble(30, 204, 130, 2);
  });
  sheet(476, 200, 176, 132, '#fff', -0.05, () => { // photo with a white border
    g.save();
    g.beginPath();
    g.rect(10, 10, 156, 100);
    g.clip();
    g.translate(10, 10);
    paintSunset(g, 156, 100, seeded(9));
    g.restore();
  });
  sheet(40, 300, 150, 110, '#d5f5e3', 0.05, () => scribble(18, 36, 114, 4));
}

// Perforated hardboard with tools hanging on pegs, facing +z, origin in its centre on the wall.
// in:  w, h – board size, wood, steel, black – materials
// out: Group
function makePegboard(w, h, wood, steel, black) {
  const g = new THREE.Group();
  const holes = canvasTexture(Math.round(w * 64), Math.round(h * 64), (c, cw, ch) => {
    c.fillStyle = '#d8c3a0';
    c.fillRect(0, 0, cw, ch);
    speckle(c, cw, ch, seeded(2), 900, 'rgba(255, 245, 225, 0.25)', 'rgba(90, 60, 30, 0.12)');
    c.fillStyle = '#3a2c1c';
    for (let y = 8; y < ch; y += 16) for (let x = 8; x < cw; x += 16) c.fillRect(x - 2, y - 2, 4, 4);
  });
  g.add(box(w + 0.2, h + 0.2, 0.08, wood, 0, -h / 2 - 0.1, 0.04), solid(new THREE.PlaneGeometry(w, h), mat(0xffffff, { map: holes }), 0, 0, 0.09));

  // Peg sticking out of the board. in: x, y – its place
  const peg = (x, y) => {
    const pin = cyl(0.035, 0.035, 0.34, steel, x, y - 0.17, 0.26, 8);
    pin.rotation.x = Math.PI / 2;
    g.add(pin);
  };
  // Ring hanging flat on the board. in: radius, tube, material, x, y, z
  const ring = (radius, tube, material, x, y, z) => g.add(solid(new THREE.TorusGeometry(radius, tube, 10, 28), material, x, y, z));

  g.add(cyl(0.07, 0.07, 1.7, wood, -1.45, -0.9, 0.24, 10), box(0.78, 0.28, 0.28, steel, -1.4, 0.72, 0.24)); // hammer
  peg(-1.62, 0.66);
  peg(-1.28, 0.66);
  g.add(box(0.15, 1.45, 0.05, steel, -0.6, -0.7, 0.15)); // ring spanner
  ring(0.17, 0.05, steel, -0.6, 0.9, 0.15);
  ring(0.17, 0.05, steel, -0.6, -0.86, 0.15);
  peg(-0.6, 0.93);
  ring(0.3, 0.13, mat(0x2f6fb5, { roughness: 0.5 }), 0.3, 0.9, 0.24); // rolls of tape
  ring(0.26, 0.11, mat(0xb9bdc2, { roughness: 0.5 }), 1.1, 0.95, 0.22);
  peg(0.3, 1.12);
  peg(1.1, 1.13);
  ring(0.5, 0.055, black, 0.75, -0.35, 0.18); // coil of cable
  ring(0.45, 0.055, black, 0.77, -0.38, 0.27);
  peg(0.75, 0.1);
  g.add(box(0.18, 2.5, 0.03, mat(0xe2b93b, { metalness: 0.3, roughness: 0.5 }), 1.72, -1.2, 0.13)); // steel rule
  peg(1.72, 1.2);
  [0xc0392b, 0xe2b93b, 0x2f6fb5].forEach((color, i) => g.add(box(0.85, 0.42, 0.5, mat(color, { roughness: 0.5 }), -1.35 + i * 0.95, -h / 2 + 0.12, 0.34))); // parts bins
  return g;
}

// Round wall clock facing +z, origin in its centre on the wall.
// in:  radius, rim – material of rim and hands
// out: { group, set(date) } – set turns the hands to the time of a Date
function makeClock(radius, rim) {
  const group = new THREE.Group();
  const body = cyl(radius, radius, 0.16, rim, 0, 0, 0, 40);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 0, 0.08);
  const dial = canvasTexture(256, 256, (g, w) => {
    const c = w / 2;
    g.fillStyle = '#fbf8f0';
    g.fillRect(0, 0, w, w);
    g.fillStyle = '#222';
    g.font = 'bold 34px Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      if (i % 3 === 0) g.fillText(i || 12, c + Math.sin(a) * c * 0.72, c - Math.cos(a) * c * 0.72 + 2);
      g.save();
      g.translate(c, c);
      g.rotate(a);
      g.fillRect(-2, -c * 0.97, 4, i % 3 ? 12 : 20);
      g.restore();
    }
  });
  const face = solid(new THREE.CircleGeometry(radius * 0.92, 40), mat(0xffffff, { map: dial, roughness: 0.5 }), 0, 0, 0.17);
  // Hand turning around the clock centre. in: w, length, z – height above the dial
  const hand = (w, length, z) => {
    const geometry = new THREE.BoxGeometry(w, length, 0.02);
    geometry.translate(0, length / 2 - 0.1, 0); // turns around a point near its end
    return solid(geometry, rim, 0, 0, z);
  };
  const hour = hand(0.1, radius * 0.55, 0.2);
  const minute = hand(0.065, radius * 0.82, 0.23);
  const cap = cyl(0.07, 0.07, 0.08, rim, 0, 0, 0, 12);
  cap.rotation.x = Math.PI / 2;
  cap.position.set(0, 0, 0.22);
  group.add(body, face, hour, minute, cap);

  // in: date – Date; clockwise seen from the room is a negative turn around z
  function set(date) {
    const minutes = date.getMinutes();
    minute.rotation.z = -(minutes / 60) * Math.PI * 2;
    hour.rotation.z = -(((date.getHours() % 12) + minutes / 60) / 12) * Math.PI * 2;
  }
  return { group, set };
}

// ============================================================
// Things on the floor: chair, cabinet, cartons, waste bin, rugs
// ============================================================
// Swivel chair standing on y = 0, seat facing +z, origin under the column.
// in:  black – plastic and fabric material, steel – column material
// out: Group
function makeChair(black, steel) {
  const g = new THREE.Group();
  const fabric = mat(0x3d5a66, { roughness: 0.95 });
  for (let i = 0; i < 5; i++) { // star base with castors
    const arm = new THREE.Group();
    arm.rotation.y = (i / 5) * Math.PI * 2;
    const wheel = cyl(0.16, 0.16, 0.14, black, 0, 0, 0, 12);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(0, 0.16, 1.45);
    arm.add(box(0.16, 0.14, 1.5, black, 0, 0.34, 0.75), wheel);
    g.add(arm);
  }
  g.add(cyl(0.11, 0.11, 3.4, steel, 0, 0.4, 0, 12));
  g.add(box(4, 0.5, 3.8, fabric, 0, 3.8, 0), box(3.6, 0.2, 3.4, black, 0, 3.6, 0)); // seat cushion on its shell
  const back = new THREE.Group(); // leans back a little
  back.position.set(0, 4, -1.9);
  back.rotation.x = -0.14;
  back.add(box(0.5, 2, 0.16, black, 0, -0.2, -0.1), box(3.8, 4.4, 0.4, fabric, 0, 1.4, 0));
  g.add(back);
  for (const side of [-1, 1]) g.add(box(0.14, 1.5, 0.14, black, side * 2.05, 3.9, -0.3), box(0.45, 0.14, 2.2, black, side * 2.05, 5.4, 0)); // armrests
  return g;
}

// Front of the drawer cabinet: three drawers with shadow gaps
// in:  g – 2D context, w, h – canvas size
function paintDrawers(g, w, h) {
  g.fillStyle = '#e7e1d3';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 3; i++) {
    const y = 14 + i * ((h - 14) / 3);
    const dh = (h - 14) / 3 - 14;
    const shadeDown = g.createLinearGradient(0, y, 0, y + dh);
    shadeDown.addColorStop(0, '#f1ece0');
    shadeDown.addColorStop(1, '#ddd6c6');
    g.fillStyle = 'rgba(60, 45, 30, 0.55)';
    g.fillRect(10, y - 3, w - 20, dh + 6);
    g.fillStyle = shadeDown;
    g.fillRect(14, y, w - 28, dh);
  }
}

// Low drawer cabinet facing +z, origin on the floor in the middle of its back.
// in:  wood – top board material, steel – handle material
// out: Group; its top is at y = 7.2
function makeCabinet(wood, steel) {
  const g = new THREE.Group();
  const [w, h, d] = [6, 7, 3.4];
  const front = mat(0xffffff, { map: canvasTexture(384, 448, paintDrawers), roughness: 0.6 });
  g.add(box(w, h, d, faceMats(mat(0xe7e1d3, { roughness: 0.6 }), { 4: front }), 0, 0, d / 2), box(w + 0.2, 0.2, d + 0.2, wood, 0, h, d / 2));
  for (let i = 0; i < 3; i++) g.add(box(1.6, 0.12, 0.14, steel, 0, h - 1.3 - i * (h / 3 - 0.07), d + 0.07));
  return g;
}

// Cardboard of the storage boxes.
// in:  taped – true for the top face: the gap between the flaps under a strip of tape
// out: material
function cartonMaterial(taped) {
  return mat(0xffffff, {
    roughness: 0.9,
    map: canvasTexture(256, 256, (g, w, h) => {
      g.fillStyle = '#b98b56';
      g.fillRect(0, 0, w, h);
      speckle(g, w, h, seeded(13), 700, 'rgba(255, 240, 210, 0.12)', 'rgba(70, 40, 10, 0.12)');
      if (!taped) return;
      g.fillStyle = 'rgba(40, 25, 10, 0.5)';
      g.fillRect(0, h / 2 - 1, w, 2);
      g.fillStyle = 'rgba(226, 205, 160, 0.85)';
      g.fillRect(0, h / 2 - 22, w, 44);
    }),
  });
}

// Wire waste bin standing on y = 0 with crumpled paper in it and one ball that missed.
// in:  rand
// out: Group
function makeBin(rand) {
  const g = new THREE.Group();
  const wire = mat(0x4a4f57, { metalness: 0.5, roughness: 0.5, side: THREE.DoubleSide });
  g.add(solid(new THREE.CylinderGeometry(1, 0.8, 2.6, 24, 1, true), wire, 0, 1.3, 0), cyl(0.8, 0.8, 0.06, wire));
  const paper = mat(0xf4f1ea, { flatShading: true });
  for (const [x, y, z] of [[-0.25, 1.9, 0.1], [0.3, 2.1, -0.2], [0.05, 2.35, 0.3], [1.5, 0.3, 0.9]]) {
    const ball = solid(new THREE.IcosahedronGeometry(0.3 + rand() * 0.1, 0), paper, x, y, z);
    ball.rotation.set(rand() * 3, rand() * 3, 0);
    g.add(ball);
  }
  return g;
}

// Rug seen from above: bordered field with rows of diamonds, fringes on the short ends
// in:  g – 2D context, w, h – canvas size
function paintRug(g, w, h) {
  g.fillStyle = '#ead9b8';
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(120, 95, 60, 0.6)';
  for (let x = 2; x < w; x += 6) { // fringe
    g.fillRect(x, 0, 2, 18);
    g.fillRect(x, h - 18, 2, 18);
  }
  g.fillStyle = '#a8432f';
  g.fillRect(0, 18, w, h - 36);
  g.strokeStyle = '#ead9b8';
  g.lineWidth = 6;
  g.strokeRect(22, 40, w - 44, h - 80);
  g.fillStyle = '#2f5d62';
  g.fillRect(40, 58, w - 80, h - 116);
  g.fillStyle = '#a8432f';
  g.fillRect(58, 76, w - 116, h - 152);
  const [cols, rows] = [4, 5];
  const [cw, ch] = [(w - 116) / cols, (h - 152) / rows];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const [x, y] = [58 + (c + 0.5) * cw, 76 + (r + 0.5) * ch];
    for (const [k, color] of [[0.42, '#ead9b8'], [0.26, (r + c) % 2 ? '#d9a441' : '#2f5d62']]) {
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(x, y - ch * k);
      g.lineTo(x + cw * k, y);
      g.lineTo(x, y + ch * k);
      g.lineTo(x - cw * k, y);
      g.fill();
    }
  }
  speckle(g, w, h, seeded(21), 5000, 'rgba(255, 240, 220, 0.1)', 'rgba(40, 20, 10, 0.12)');
}

// Round rug seen from above: rings of wool on a square canvas (the corners are never shown)
// in:  g – 2D context, w – canvas size
function paintRoundRug(g, w) {
  [[1, '#e6dcc6'], [0.92, '#2f5d62'], [0.84, '#e6dcc6'], [0.6, '#d9a441'], [0.52, '#e6dcc6'], [0.26, '#2f5d62']].forEach(([k, color]) => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(w / 2, w / 2, (w / 2) * k, 0, Math.PI * 2);
    g.fill();
  });
  speckle(g, w, w, seeded(23), 4000, 'rgba(255, 240, 220, 0.1)', 'rgba(40, 20, 10, 0.1)');
}

// ============================================================
// Textures (TextureLoader, sRGB, RepeatWrapping)
// ============================================================
// out: texture repeat of the floor for `tiles` tiles across the room, square on the floor
function floorRepeat(tiles) {
  return [tiles, (tiles * ROOM_D) / ROOM_W];
}

// Puts the image maps on the floor, desk top, case walls and sky.
// A texture that fails to load, or a model that is not there, leaves the
// plain colour.
// in:  ctx, room from makeRoom, settings (floorRepeat)
async function loadTextures({ scene, renderer }, room, settings) {
  const loader = new THREE.TextureLoader();
  let caseShell;
  scene.getObjectByName('case')?.traverse(o => o.material?.name === 'caseShell' && (caseShell = o.material));
  const jobs = [
    { url: 'texture/floor.jpg', materials: [room.floor.material], repeat: floorRepeat(settings.floorRepeat) },
    { url: 'texture/wood.png', materials: [scene.getObjectByName('deskTop')?.material], repeat: [2, 2], white: true },
    { url: 'texture/carbon.png', materials: [caseShell], white: true },
    { url: 'texture/room.jpg', materials: [room.sky.material], white: true },
  ];
  await Promise.allSettled(jobs.map(async ({ url, materials, repeat, white }) => {
    const texture = await loader.loadAsync(asset(url));
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    if (repeat) {
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(...repeat);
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
function initGui({ scene, gui }, settings, room, fog) {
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
  guiLabel(folder.add(settings, 'floorRepeat', 1, 16, 1), 'env.floorRepeat').onChange(v => room.floor.material.map?.repeat.set(...floorRepeat(v)));
  guiLabel(folder.add(settings, 'showRoom'), 'env.room').onChange(v => {
    room.group.visible = v;
    room.sky.visible = !v;
  });
  for (const key of ['wallUpper', 'wallLower', 'trim']) guiLabel(folder.addColor(settings, key), `env.${key}`).onChange(room.paint);
  guiLabel(folder.addColor(settings, 'ceiling'), 'env.ceiling').onChange(v => room.ceiling.color.set(v));
  folder.close();
}
