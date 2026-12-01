/*
 * PC Builder 3D – models.js
 * Procedural 3D models built from Three.js primitives and canvas textures:
 * desk, case, monitor, cables, every purchasable part, screws, thermal
 * paste, cable plugs, the delivery box, side table, power strip, wall
 * outlet and shop tablet, plus the two tools loaded from OBJ + MTL files.
 * Each part model has its origin at the bottom centre of the place where
 * it plugs in, so it can be dropped straight onto a slot.
 * Author:  Andrii Kolomiiets
 * Version: 3.3, 2026-12-01
 */
import * as THREE from 'three';
import { MTLLoader } from 'three/addons/loaders/MTLLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';

// ============================================================
// Helpers
// ============================================================
const PX = 400;      // texture pixels per scene unit (1 unit = 1 dm)
const PCB_T = 0.04;  // thickness of the motherboard PCB
// x, z of the six motherboard mounting holes = the brass standoffs in the case
const BOARD_HOLES = [[-1.12, -1.42], [1.12, -1.42], [-1.12, 0.3], [1.12, 0.3], [-1.12, 1.42], [1.12, 1.42]];

// Every lit material is a MeshStandardMaterial made here (lighting.js relies on it)
function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.1, ...opts });
}

// Material coloured by a texture. With bump > 0 the same image is also the
// bump map (bright = raised), which costs no second texture.
function skin(texture, bump = 0, opts = {}) {
  return mat(0xffffff, { map: texture, ...(bump && { bumpMap: texture, bumpScale: bump }), ...opts });
}

// Mesh that casts and receives shadows
function solid(geometry, material, x, y, z) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Box whose bottom face sits at y (not its centre); material may be an array of 6
function box(w, h, d, material, x = 0, y = 0, z = 0) {
  return solid(new THREE.BoxGeometry(w, h, d), material, x, y + h / 2, z);
}

// Upright cylinder whose bottom face sits at y; material may be [side, top, bottom]
function cyl(rTop, rBottom, h, material, x = 0, y = 0, z = 0, segments = 24) {
  return solid(new THREE.CylinderGeometry(rTop, rBottom, h, segments), material, x, y + h / 2, z);
}

// Six box-face materials: `base` everywhere except the faces listed in `special`.
// BoxGeometry face order: 0 +x, 1 -x, 2 +y, 3 -y, 4 +z, 5 -z
function faceMats(base, special) {
  return Array.from({ length: 6 }, (_, i) => special[i] ?? base);
}

// Outline of a rectangle w × h with corners of radius r, centred on the origin
function roundedRect(w, h, r) {
  const x = w / 2, y = h / 2;
  return new THREE.Shape()
    .moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0)
    .lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2)
    .lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI)
    .lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
}

// Flat plate cut from a shape (holes included), in the xy plane from z = 0 to z = depth.
// material may be [faces, edge]
function plate(shape, depth, material) {
  return solid(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 24 }), material, 0, 0, 0);
}

// ============================================================
// Procedural textures: painted once on a canvas, cached by key,
// so equal parts share one texture
// ============================================================
const textures = new Map();

// Repeatable random numbers 0..1 from a text seed: a texture looks the same on every run
function seeded(text) {
  let a = 2166136261;
  for (const ch of text) a = Math.imul(a ^ ch.charCodeAt(0), 16777619);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// CSS colour moved toward white (k > 0) or black (k < 0); in: hex number or CSS string
function tone(color, k = 0) {
  const { r, g, b } = new THREE.Color(color).getRGB({}, THREE.SRGBColorSpace);
  const target = k > 0 ? 255 : 0;
  return `rgb(${[r, g, b].map(c => Math.round(c * 255 * (1 - Math.abs(k)) + target * Math.abs(k))).join(',')})`;
}

// Returns the texture cached under key, painting it first when it is new.
// in:  key, w, h – canvas size in px, paint(g, rand) – draws on the 2D context
function canvasTexture(key, w, h, paint) {
  if (!textures.has(key)) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    paint(canvas.getContext('2d'), seeded(key));
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    textures.set(key, texture);
  }
  return textures.get(key);
}

// Marks the texture cache before a throw-away model of a part is built (a shop
// picture), so the textures printed for that part alone can be freed afterwards
// and a picture of every catalog part does not keep them all in memory.
// in:  part – the part about to be built (its own texture keys start with its id)
// out: release() – disposes and forgets that part's textures painted since the
//      mark; textures that existed before (a model in the scene uses them) and
//      the ones shared between parts stay cached
export function textureCheckpoint(part) {
  const known = new Set(textures.keys());
  return () => textures.forEach((texture, key) => {
    if (known.has(key) || !key.startsWith(`${part.id}|`)) return;
    texture.dispose();
    textures.delete(key);
  });
}

// Text on a canvas, vertically centred on y; maxWidth squeezes long text
function print(g, text, x, y, size, { color = '#fff', align = 'left', font = 'bold', maxWidth } = {}) {
  g.font = `${font} ${Math.round(size)}px Arial, sans-serif`;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(text, x, y, maxWidth);
}

// Filled circle
function disc(g, x, y, r, color) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}

// Black bars of random width on a white field
function barcode(g, x, y, w, h, rand) {
  g.fillStyle = '#fff';
  g.fillRect(x - 4, y - 4, w + 8, h + 8);
  g.fillStyle = '#111';
  for (let i = 0; i < w; i += 1 + Math.floor(rand() * 3)) if (rand() < 0.55) g.fillRect(x + i, y, 1 + Math.floor(rand() * 2), h);
}

// Fake serial / batch code: every A becomes a random letter, every 0 a random digit
function code(rand, pattern) {
  return pattern.replace(/[A0]/g, c => (c === 'A' ? String.fromCharCode(65 + Math.floor(rand() * 26)) : Math.floor(rand() * 10)));
}

// Surface finishes painted over the base colour: fn(g, w, h, rand, color)
const FINISH = {
  plain() {},
  // matte plastic or paint: fine light and dark speckles
  matte(g, w, h, rand) {
    for (let i = 0; i < (w * h) / 30; i++) {
      g.fillStyle = rand() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.09)';
      g.fillRect(rand() * w, rand() * h, 2, 2);
    }
  },
  // brushed metal: faint streaks along x
  brushed(g, w, h, rand) {
    for (let i = 0; i < h * 5; i++) {
      g.fillStyle = `rgba(${rand() < 0.5 ? '255,255,255' : '0,0,0'},${0.02 + rand() * 0.06})`;
      g.fillRect(rand() * w * 1.5 - w / 2, rand() * h, w * (0.2 + rand()), 1);
    }
  },
  // perforated sheet metal: staggered rows of round holes
  mesh(g, w, h) {
    for (let row = 0, y = 9; y < h; row++, y += 15) for (let x = row % 2 ? 17 : 8; x < w; x += 17) disc(g, x, y, 6, '#050506');
  },
  // corrugated cardboard: flute shadows and paper fibres
  cardboard(g, w, h, rand) {
    g.fillStyle = 'rgba(70,40,10,0.05)';
    for (let x = 0; x < w; x += 9) g.fillRect(x, 0, 3, h);
    for (let i = 0; i < (w * h) / 50; i++) {
      g.fillStyle = rand() < 0.5 ? 'rgba(255,240,210,0.09)' : 'rgba(70,40,10,0.09)';
      g.fillRect(rand() * w, rand() * h, 2 + rand() * 16, 1.5);
    }
  },
  // printed circuit board: copper pours, trace bundles with vias, small SMD parts and chips
  pcb(g, w, h, rand, color) {
    const pick = (a, b) => a + rand() * (b - a);
    g.fillStyle = tone(color, 0.05);
    for (let i = 0; i < (w * h) / 50000; i++) g.fillRect(pick(0, w), pick(0, h), pick(40, 240), pick(40, 240));

    g.strokeStyle = tone(color, 0.17);
    g.lineWidth = 1.5;
    for (let i = 0; i < (w * h) / 7000; i++) {
      const vertical = rand() < 0.5;
      const at = (a, b) => (vertical ? [b, a] : [a, b]); // swaps the axes of a vertical bundle
      const x = pick(0, vertical ? h : w), y = pick(0, vertical ? w : h);
      const run = pick(20, 170), bend = pick(8, 50), dir = rand() < 0.5 ? -1 : 1, tail = pick(20, 170);
      for (let k = 1 + Math.floor(rand() * 7); k > 0; k--) {
        const o = y + k * 5;
        const line = [at(x, o), at(x + run, o), at(x + run + bend, o + dir * bend), at(x + run + bend + tail, o + dir * bend)];
        g.beginPath();
        line.forEach((p, j) => (j ? g.lineTo(...p) : g.moveTo(...p)));
        g.stroke();
        for (const end of [line[0], line[3]]) {
          disc(g, ...end, 2.6, tone(color, 0.45));
          disc(g, ...end, 1, '#07090a');
        }
      }
    }
    for (let i = 0; i < (w * h) / 4500; i++) { // resistors and capacitors between two solder pads
      const x = pick(0, w), y = pick(0, h), flat = rand() < 0.5;
      g.fillStyle = '#b9bdc2';
      g.fillRect(x, y, flat ? 11 : 5, flat ? 5 : 11);
      g.fillStyle = rand() < 0.5 ? '#151517' : '#9c8258';
      g.fillRect(x + (flat ? 3 : 0), y + (flat ? 0 : 3), 5, 5);
    }
    for (let i = 0; i < (w * h) / 80000; i++) { // chips with pin rows on two sides
      const x = pick(0, w), y = pick(0, h), s = pick(22, 48);
      g.fillStyle = '#b9bdc2';
      for (let p = 2; p < s - 3; p += 5) g.fillRect(x + p, y - 4, 2.5, s + 8);
      g.fillStyle = '#141517';
      g.fillRect(x, y, s, s);
      disc(g, x + 5, y + 5, 1.6, '#5b5f64');
    }
  },
};

// Texture of a flat surface: base colour, a finish and optional print on top.
// in:  key, wu × hu – size in scene units, finish – key of FINISH, color,
//      draw(g, w, h, rand) – print in px, px – pixels per unit
function surface(key, wu, hu, finish, color, draw, px = PX) {
  const w = Math.round(wu * px), h = Math.round(hu * px);
  return canvasTexture(key, w, h, (g, rand) => {
    g.fillStyle = tone(color);
    g.fillRect(0, 0, w, h);
    FINISH[finish](g, w, h, rand, color);
    draw?.(g, w, h, rand);
  });
}

// Heatsink fins: `count` ridges shaded from crest to gap, across the image
// (or down it when vertical). Doubles as its own bump map.
function finTexture(color, count, vertical = false) {
  const size = Math.min(1024, count * 16);
  return canvasTexture(`fins|${color}|${count}|${vertical}`, vertical ? 8 : size, vertical ? size : 8, g => {
    const ridges = g.createLinearGradient(0, 0, vertical ? 0 : size, vertical ? size : 0);
    for (let i = 0; i < count; i++) {
      for (const [at, k] of [[0, -0.8], [0.25, 0.3], [0.6, 0], [0.85, -0.45]]) ridges.addColorStop((i + at) / count, tone(color, k));
    }
    g.fillStyle = ridges;
    g.fillRect(0, 0, size, size);
  });
}

// Wire fan guard on a transparent background: rings and four spokes
function grillTexture() {
  return canvasTexture('grill', 512, 512, g => {
    g.strokeStyle = '#b4b9bf';
    g.lineWidth = 7;
    for (let r = 46; r <= 250; r += 34) {
      g.beginPath();
      g.arc(256, 256, r, 0, Math.PI * 2);
      g.stroke();
    }
    g.lineWidth = 10;
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      g.beginPath();
      g.moveTo(256 + 40 * Math.cos(a), 256 + 40 * Math.sin(a));
      g.lineTo(256 + 250 * Math.cos(a), 256 + 250 * Math.sin(a));
      g.stroke();
    }
    disc(g, 256, 256, 44, '#2a2c30');
  });
}

// Mating face of a power connector: cols × rows square cavities with a gold pin each
function pinTexture(cols, rows, color = '#141517') {
  const cell = 24;
  return canvasTexture(`pins|${cols}|${rows}|${color}`, cols * cell, rows * cell, g => {
    g.fillStyle = tone(color);
    g.fillRect(0, 0, cols * cell, rows * cell);
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      g.fillStyle = '#050506';
      g.fillRect(c * cell + 4, r * cell + 4, cell - 8, cell - 8);
      disc(g, (c + 0.5) * cell, (r + 0.5) * cell, 3.5, '#c9a94e');
    }
  });
}

// Top of a card or memory slot: a dark slit with gold contacts; vertical = slot along z
function slotTexture(color, vertical) {
  const long = 512, short = 24;
  return canvasTexture(`slot|${color}|${vertical}`, vertical ? short : long, vertical ? long : short, g => {
    if (vertical) g.setTransform(0, 1, 1, 0, 0, 0); // swap x and y
    g.fillStyle = tone(color);
    g.fillRect(0, 0, long, short);
    g.fillStyle = '#030303';
    g.fillRect(8, 8, long - 16, 8);
    g.fillStyle = '#b89b4a';
    for (let x = 10; x < long - 10; x += 5) g.fillRect(x, 9, 2, 6);
  });
}

// Plain text label (kept for callers that need a quick sticker).
// in: text, colours, canvas size; out: CanvasTexture (not cached)
export function labelTexture(text, { bg = '#111', fg = '#eee', width = 256, height = 64, font } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = fg;
  ctx.font = font ?? `bold ${Math.round(height * 0.45)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, height / 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// ============================================================
// Environment: desk, side table, case, monitor, cables, fan
// ============================================================
// Fan rotor spinning around its local y axis (see userData.spin).
// in: radius, blade colour, label – text on the round hub sticker
export function makeFan(radius, color = 0x2b2d31, label = '') {
  const fan = new THREE.Group();
  const sticker = surface(`hub|${label}`, 1, 1, 'brushed', '#c9cdd2', (g, w) => {
    g.strokeStyle = '#30343a';
    g.lineWidth = 6;
    g.beginPath();
    g.arc(w / 2, w / 2, w * 0.42, 0, Math.PI * 2);
    g.stroke();
    print(g, label, w / 2, w / 2, w * 0.2, { color: '#30343a', align: 'center', maxWidth: w * 0.74 });
  }, 128);
  const dark = mat(0x111214);
  fan.add(cyl(radius * 0.32, radius * 0.32, 0.035, [dark, skin(sticker), dark], 0, -0.0175, 0));
  const bladeMat = mat(color, { roughness: 0.5 });
  const count = 9;
  for (let i = 0; i < count; i++) {
    const arm = new THREE.Group();
    arm.rotation.y = (i / count) * Math.PI * 2;
    const blade = box(radius * 0.68, 0.008, radius * 0.3, bladeMat, radius * 0.62, -0.004, 0);
    blade.rotation.set(0.45, 0.25, 0);
    arm.add(blade);
    fan.add(arm);
  }
  fan.userData.spin = true;
  return fan;
}

// Desk, 12 × 10 units, top surface at y = 0, legs down to the floor (y = -7.5).
// out: Group "desk"; its top mesh "deskTop" gets a wood texture in environment.js
export function makeDesk() {
  const g = new THREE.Group();
  g.name = 'desk';
  const top = box(12, 0.3, 10, mat(0x5a4636, { roughness: 0.85 }), 0, -0.3, 0.5);
  top.name = 'deskTop';
  g.add(top);
  const legMat = mat(0x24262a, { metalness: 0.6, roughness: 0.4 });
  for (const x of [-5.6, 5.6]) for (const z of [-4.1, 5.1]) g.add(box(0.4, 7.2, 0.4, legMat, x, -7.5, z));
  return g;
}

// Side table where the delivery box lands: top surface at y = 0, origin at
// the top centre, legs down to the floor (y = -7.5).
// in:  w, d – size of the top along x and z
// out: Group "sideTable" with the top mesh "sideTableTop"
export function makeSideTable(w = 6, d = 8) {
  const g = new THREE.Group();
  g.name = 'sideTable';
  const laminate = skin(surface(`table|top|${w}|${d}`, w, d, 'brushed', '#d8d2c6', null, 128), 0, { roughness: 0.7 });
  const top = box(w, 0.2, d, faceMats(mat(0xb9b2a4, { roughness: 0.7 }), { 2: laminate }), 0, -0.2, 0);
  top.name = 'sideTableTop';
  g.add(top);
  const steel = mat(0x3a3e45, { metalness: 0.3, roughness: 0.5 });
  const [lx, lz] = [w / 2 - 0.25, d / 2 - 0.25]; // leg centres
  for (const x of [-lx, lx]) {
    for (const z of [-lz, lz]) g.add(box(0.3, 7.3, 0.3, steel, x, -7.5, z));
    g.add(box(0.2, 0.3, 2 * lz - 0.3, steel, x, -0.5, 0), box(0.12, 0.12, 2 * lz - 0.3, steel, x, -5.5, 0)); // apron and foot rail
  }
  for (const z of [-lz, lz]) g.add(box(2 * lx - 0.3, 0.3, 0.2, steel, 0, -0.5, z));
  return g;
}

// Open computer case lying on its side: a steel tray with four low walls, six
// brass standoffs under the motherboard's screw holes, a ledge on the rear
// wall that the graphics card bracket is screwed to and the power button in a
// console on top of the front wall.
// out: Group "case"; the walls share material "caseShell" (textured in environment.js);
//      userData: powerButton (Group at the button's base, pressed by moving it
//      down 0.02), powerLed (material of the ring around it, dark until the
//      caller sets its emissive colour)
export function makeCase() {
  const g = new THREE.Group();
  g.name = 'case';
  const tray = skin(surface('case|tray', 3, 5, 'matte', '#2f3338', null, 128), 0, { metalness: 0.5, roughness: 0.55 });
  const shell = mat(0x2c3036, { metalness: 0.4, roughness: 0.5 });
  shell.name = 'caseShell';
  const H = 0.7;
  g.add(box(3.0, 0.04, 5.0, tray, 0, 0, 0.8));     // motherboard tray
  g.add(box(0.04, H, 5.0, shell, -1.5, 0, 0.8));   // rear wall (I/O side)
  g.add(box(0.04, H, 5.0, shell, 1.5, 0, 0.8));    // front wall
  g.add(box(3.0, H, 0.04, shell, 0, 0, -1.7));     // top wall
  g.add(box(3.0, H, 0.04, shell, 0, 0, 3.3));      // bottom wall (PSU end)
  g.add(box(0.04, 0.52, 0.5, shell, -1.5, H, 0.67), box(0.32, 0.03, 0.5, shell, -1.36, 1.19, 0.67)); // expansion-slot ledge

  const brass = mat(0xc9a94e, { metalness: 0.5, roughness: 0.35 });
  for (const [x, z] of BOARD_HOLES) g.add(cyl(0.05, 0.05, 0.04, brass, x, 0.04, z, 6));

  // power button: a console riding on the front wall at the end near the viewer
  const BX = 1.5, BY = H + 0.1, BZ = 2.6; // centre of the console top
  g.add(box(0.35, 0.1, 0.35, shell, BX, H, BZ), box(0.12, 0.16, 0.31, shell, BX, H - 0.16, BZ));
  const powerLed = mat(0x15171a, { emissive: 0x000000, roughness: 0.3 });
  powerLed.userData.led = true; // keeps lighting.js from swapping it for a copy
  g.add(cyl(0.15, 0.15, 0.012, powerLed, BX, BY, BZ, 40));
  const symbol = surface('case|power', 0.22, 0.22, 'brushed', '#3a3e45', (c, w) => {
    c.strokeStyle = '#e6e9ed';
    c.lineWidth = w * 0.09;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(w / 2, w * 0.53, w * 0.24, -Math.PI * 0.28, Math.PI * 1.28); // open at the top
    c.moveTo(w / 2, w * 0.2);
    c.lineTo(w / 2, w * 0.5);
    c.stroke();
  }, 640);
  const cap = { metalness: 0.5, roughness: 0.35 };
  const powerButton = new THREE.Group();
  powerButton.position.set(BX, BY, BZ);
  powerButton.rotation.y = Math.PI / 2; // top of the symbol toward the back of the desk
  powerButton.add(cyl(0.11, 0.11, 0.035, [mat(0x3a3e45, cap), skin(symbol, 0, cap), mat(0x3a3e45, cap)], 0, 0, 0, 32));
  g.add(powerButton);
  g.userData = { powerButton, powerLed };
  return g;
}

// Tablet lying flat with a shop page on its lit screen, 2.4 × 0.08 × 1.6,
// origin bottom centre; the top of the page points to -z.
// out: Group "tablet"; userData.screen = the screen mesh
export function makeTablet() {
  const g = new THREE.Group();
  g.name = 'tablet';
  const W = 2.4, H = 0.08, D = 1.6, BEZEL = 0.1;
  const glass = mat(0x0b0c0e, { roughness: 0.15 });
  const body = plate(roundedRect(W, D, 0.12), H, [glass, mat(0x8d9299, { metalness: 0.6, roughness: 0.35 })]);
  body.rotation.x = -Math.PI / 2; // the plate's depth becomes the height
  const lens = cyl(0.02, 0.02, 0.002, mat(0x1c2a44, { roughness: 0.2 }), -W / 2 + BEZEL / 2, H, 0, 16);

  const page = surface('tablet|shop', W - 2 * BEZEL, D - 2 * BEZEL, 'plain', '#e9edf2', (c, w, h, rand) => {
    const navy = '#1f2a44', orange = '#f08a24';
    const card = (x, y, cw, ch, r, color) => {
      c.fillStyle = color;
      c.beginPath();
      c.roundRect(x, y, cw, ch, r);
      c.fill();
    };
    // header: title, search field, cart with the number of items
    c.fillStyle = navy;
    c.fillRect(0, 0, w, 84);
    print(c, 'PC SHOP', 30, 44, 40);
    card(250, 22, 380, 42, 21, '#39466a');
    print(c, 'Ryzen 7 ...', 274, 44, 20, { color: '#aeb8d0', font: '' });
    const cx = w - 74, cy = 46;
    c.strokeStyle = '#fff';
    c.lineWidth = 5;
    c.lineJoin = 'round';
    c.beginPath(); // cart: handle, basket, two wheels
    c.moveTo(cx - 34, cy - 20);
    c.lineTo(cx - 22, cy - 20);
    c.lineTo(cx - 12, cy + 10);
    c.lineTo(cx + 18, cy + 10);
    c.lineTo(cx + 24, cy - 10);
    c.lineTo(cx - 18, cy - 10);
    c.stroke();
    disc(c, cx - 8, cy + 22, 5, '#fff');
    disc(c, cx + 14, cy + 22, 5, '#fff');
    disc(c, cx + 26, cy - 22, 15, orange);
    print(c, '3', cx + 26, cy - 21, 20, { align: 'center' });

    // category chips, the first one selected
    [86, 70, 96, 64, 78, 70, 64].reduce((x, cw, i) => {
      card(x, 102, cw, 30, 15, i ? '#cfd6e0' : navy);
      return x + cw + 12;
    }, 30);

    // product tiles: picture, two lines of text, price, add button
    const pictures = [
      (x, y) => { // processor
        card(x - 34, y - 34, 68, 68, 4, '#2c7a4b');
        card(x - 25, y - 25, 50, 50, 3, '#c2c6cb');
      },
      (x, y) => { // graphics card
        card(x - 60, y - 26, 120, 52, 6, '#22252b');
        for (const s of [-1, 1]) disc(c, x + s * 28, y, 19, '#5b6470');
      },
      (x, y) => { // memory
        card(x - 60, y - 16, 120, 32, 3, '#30343a');
        c.fillStyle = '#c9a94e';
        c.fillRect(x - 56, y + 10, 112, 6);
      },
      (x, y) => { // power supply
        card(x - 42, y - 34, 84, 68, 5, '#22252b');
        disc(c, x, y, 25, '#5b6470');
      },
    ];
    const cols = 4, gap = 20, tw = (w - 60 - (cols - 1) * gap) / cols, th = 184;
    for (let i = 0; i < 2 * cols; i++) {
      const x = 30 + (i % cols) * (tw + gap), y = 150 + Math.floor(i / cols) * (th + gap);
      card(x + 2, y + 3, tw, th, 12, '#cdd3db'); // shadow
      card(x, y, tw, th, 12, '#fff');
      pictures[(i + Math.floor(i / cols)) % pictures.length](x + tw / 2, y + 54);
      card(x + 14, y + 106, tw * (0.5 + rand() * 0.3), 9, 4, '#8a93a3');
      card(x + 14, y + 123, tw * (0.3 + rand() * 0.3), 7, 3, '#c3c9d3');
      print(c, `${Math.round(60 + rand() * 500)} €`, x + 14, y + 156, 24, { color: navy });
      disc(c, x + tw - 28, y + 154, 16, orange);
      print(c, '+', x + tw - 28, y + 154, 26, { align: 'center' });
    }
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(W - 2 * BEZEL, D - 2 * BEZEL), new THREE.MeshBasicMaterial({ map: page, toneMapped: false }));
  screen.rotation.x = -Math.PI / 2;
  screen.position.y = H + 0.001;
  g.add(body, lens, screen);
  g.userData.screen = screen;
  return g;
}

// Monitor: a 16:9 screen with thin bezels on a slim metal stand, about 6 wide
// and 4.4 tall, origin bottom centre of the foot, the screen facing +z and
// leaning back a little. The screen shows a canvas that screen.js paints.
// in:  anisotropy – of the screen texture (the renderer's maximum keeps text sharp at a flat angle)
// out: { group, canvas, context, texture } – Group "monitor", the 2560 × 1440 px canvas of the
//      screen with its 2D context; whoever paints sets texture.needsUpdate
export function makeMonitor(anisotropy = 8) {
  const g = new THREE.Group();
  g.name = 'monitor';
  const SW = 5.88, SH = (SW * 9) / 16;        // lit screen
  const BEZEL = 0.04, CHIN = 0.11, T = 0.07;  // frame at the top and sides, below the screen, panel thickness
  const W = SW + 2 * BEZEL, H = SH + BEZEL + CHIN;
  const LIFT = 0.9;                           // desk to the lower edge of the panel
  const TILT = 0.06;                          // radians the panel leans back
  const shell = mat(0x121315, { roughness: 0.45 });
  const metal = mat(0x565a61, { metalness: 0.7, roughness: 0.35 });

  const foot = plate(roundedRect(2.2, 1.3, 0.1), 0.04, metal);
  foot.rotation.x = -Math.PI / 2; // the plate's depth becomes the height
  foot.position.z = -0.1;
  g.add(foot, box(0.3, LIFT + H / 2, 0.07, metal, 0, 0.04, -0.3)); // foot and neck

  const canvas = document.createElement('canvas');
  canvas.width = 2560;
  canvas.height = 1440;
  const context = canvas.getContext('2d');
  context.fillRect(0, 0, canvas.width, canvas.height); // black until the first paint
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  screen.position.set(0, (CHIN - BEZEL) / 2, 0.001);

  // the panel turns around its centre, where the hinge of the neck holds it
  const head = new THREE.Group();
  head.position.y = LIFT + H / 2;
  head.rotation.x = -TILT;
  head.add(
    solid(new THREE.BoxGeometry(W, H, T), shell, 0, 0, -T / 2),
    solid(new THREE.BoxGeometry(W * 0.5, H * 0.5, 0.1), shell, 0, 0, -T - 0.05),   // electronics on the back
    solid(new THREE.BoxGeometry(0.5, 0.5, 0.14), metal, 0, 0, -T - 0.14),          // hinge
    screen,
  );
  g.add(head);
  return { group: g, canvas, context, texture };
}

// Power cable along a smooth curve through the given points.
// in: points – Vector3[], color; out: Mesh
export function makeCable(points, color = 0xd9d9d9) {
  const curve = new THREE.CatmullRomCurve3(points);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.035, 8, false), mat(color, { roughness: 0.75 }));
  mesh.castShadow = true;
  return mesh;
}

// ============================================================
// Motherboard, 2.44 × 3.05 units (ATX 244 × 305 mm)
// ============================================================
// Top of the PCB: traces plus the silkscreen that names this board.
// Canvas x = board x, canvas y = board z (seen from above, rear I/O on the left).
function boardTexture(part) {
  return surface(`${part.id}|pcb`, 2.44, 3.05, 'pcb', part.color, g => {
    const X = x => (x + 1.22) * PX, Z = z => (z + 1.525) * PX;
    const silk = '#dfe5e1';
    const small = { color: silk, align: 'center', font: '' };
    for (const [x, z] of BOARD_HOLES) { // plated mounting holes
      disc(g, X(x), Z(z), 0.065 * PX, '#c2c6cb');
      disc(g, X(x), Z(z), 0.032 * PX, '#060607');
    }
    g.strokeStyle = silk;
    g.lineWidth = 3;
    g.strokeRect(X(-0.55), Z(-0.95), 0.7 * PX, 0.7 * PX); // cooler keep-out around the socket
    print(g, part.socket, X(-0.2), Z(-0.18), 0.085 * PX, { color: silk, align: 'center' });
    print(g, part.brand, X(0.1), Z(0.34), 0.12 * PX, { color: silk, font: 'italic bold', maxWidth: 0.9 * PX });
    print(g, part.name, X(0.1), Z(0.45), 0.055 * PX, { color: silk, maxWidth: 0.9 * PX });
    ['A1', 'A2', 'B1', 'B2'].forEach((name, i) => print(g, name, X(0.5 + i * 0.12), Z(0.2), 0.045 * PX, small));
    print(g, part.ram, X(0.94), Z(0.2), 0.045 * PX, { color: silk });
    print(g, 'PCIEX16_1', X(-0.55), Z(0.47), 0.04 * PX, small);
    print(g, 'PCIEX1_1', X(-0.85), Z(0.97), 0.04 * PX, small);
    print(g, 'M2_1', X(-0.84), Z(0.15), 0.04 * PX, { ...small, align: 'right' });
    print(g, 'ATX_PWR', X(1.0), Z(0.12), 0.04 * PX, small);
    print(g, 'CPU_PWR', X(-0.62), Z(-1.4), 0.04 * PX, { ...small, align: 'left' });
    print(g, 'DEBUG', X(0.9), Z(-1.28), 0.04 * PX, { ...small, align: 'right' });
    print(g, 'F_PANEL', X(0.8), Z(1.37), 0.04 * PX, small);
    for (let i = 0; i < 9; i++) for (const z of [1.43, 1.475]) disc(g, X(0.62 + i * 0.045), Z(z), 0.012 * PX, '#c9a94e');
    g.strokeStyle = '#cdb85c'; // audio section border
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(X(-1.22), Z(1.14));
    g.lineTo(X(-0.74), Z(1.14));
    g.lineTo(X(-0.62), Z(1.26));
    g.lineTo(X(-0.62), Z(1.525));
    g.stroke();
  });
}

// Contact field of the CPU socket: pin holes (AM4, PGA) or gold pads (LGA)
function socketTexture(pga) {
  return surface(`socket|${pga}`, 0.5, 0.5, 'plain', pga ? '#d6cfbb' : '#1a1b1e', (g, w) => {
    const n = 26, pitch = (w * 0.88) / n, first = w * 0.06 + pitch / 2;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      if (Math.abs(i - (n - 1) / 2) < 4 && Math.abs(j - (n - 1) / 2) < 4) continue; // empty centre
      disc(g, first + i * pitch, first + j * pitch, pitch * 0.3, pga ? '#3d382c' : '#c9a94e');
    }
    g.fillStyle = pga ? '#3d382c' : '#c9a94e'; // corner mark for pin 1
    g.beginPath();
    g.moveTo(0, w);
    g.lineTo(w * 0.09, w);
    g.lineTo(0, w * 0.91);
    g.fill();
  }, 640);
}

// Motherboard with socket, lever, slots, heatsinks and power sockets.
// in:  part – board from the catalog (color, socket, chipset, ram, brand, name)
// out: Group; userData: ports { main, cpu }, debugLed, lever + leverOpen / leverClosed,
//      screws [6], socket
function makeBoard(part) {
  const g = new THREE.Group();
  const T = PCB_T;
  const SX = -0.2, SZ = -0.6; // centre of the CPU socket
  const black = mat(0x141517, { roughness: 0.5 });
  const grey = mat(0x8d9299, { roughness: 0.5 });
  const steel = mat(0xc2c6cb, { metalness: 0.5, roughness: 0.35 });
  const gold = mat(0xc9a94e, { metalness: 0.5, roughness: 0.35 });
  const metal = { metalness: 0.6, roughness: 0.4 };
  const alu = mat(0x474c54, metal);

  g.add(box(2.44, T, 3.05, faceMats(mat(tone(part.color, -0.3)), { 2: skin(boardTexture(part), 0.25, { roughness: 0.7 }) })));

  // CPU socket and its retention frame
  const pga = part.socket === 'AM4';
  g.add(box(0.5, 0.02, 0.5, faceMats(black, { 2: skin(socketTexture(pga)) }), SX, T, SZ));
  const frame = pga ? black : steel;
  for (const s of [-1, 1]) g.add(box(0.58, 0.03, 0.04, frame, SX, T, SZ + s * 0.27), box(0.04, 0.03, 0.5, frame, SX + s * 0.27, T, SZ));

  // retention lever: a pivot Group on the hinge; arm, handle and grip are its
  // children, so turning the pivot around x swings all of them (parent-child)
  const lever = new THREE.Group();
  lever.position.set(SX + 0.32, T + 0.03, SZ - 0.25);
  lever.add(box(0.02, 0.02, 0.5, steel, 0, -0.01, 0.25), box(0.1, 0.02, 0.02, steel, 0.05, -0.01, 0.49),
    box(0.04, 0.035, 0.06, black, 0.11, -0.0175, 0.49));
  g.add(lever, box(0.05, 0.035, 0.05, steel, SX + 0.32, T, SZ - 0.25));

  // memory slots A1 A2 B1 B2 with their latches
  const latch = mat(0xd9dce0, { roughness: 0.5 });
  const ramTops = [skin(slotTexture('#141517', true)), skin(slotTexture('#8d9299', true))];
  [0.5, 0.62, 0.74, 0.86].forEach((x, i) => {
    g.add(box(0.06, 0.08, 1.35, faceMats(i % 2 ? grey : black, { 2: ramTops[i % 2] }), x, T, SZ));
    for (const z of [-1.3, 0.1]) g.add(box(0.07, 0.11, 0.05, latch, x, T, z));
  });

  // expansion slots, M.2 pad with connector and standoff
  const slotTop = skin(slotTexture('#141517', false));
  g.add(box(0.9, 0.08, 0.07, faceMats(black, { 2: slotTop }), -0.55, T, 0.55), box(0.05, 0.1, 0.07, latch, -0.075, T, 0.55));
  g.add(box(0.3, 0.08, 0.07, faceMats(black, { 2: slotTop }), -0.85, T, 1.05));
  g.add(box(0.8, 0.01, 0.22, mat(0x1a1d1c), -0.35, T, 0.15), box(0.05, 0.05, 0.24, black, -0.78, T, 0.15),
    cyl(0.03, 0.03, 0.01, gold, 0.05, T, 0.15, 12));

  // power sockets
  g.add(box(0.12, 0.12, 0.5, faceMats(black, { 2: skin(pinTexture(2, 12)) }), 1.12, T, -0.2));
  g.add(box(0.3, 0.1, 0.12, faceMats(black, { 2: skin(pinTexture(4, 2)) }), -0.8, T, -1.4));

  // VRM heatsinks (fins across the long side), chipset heatsink, rear I/O block
  const finsU = n => skin(finTexture('#565c66', n), 1.5, metal);
  const finsV = n => skin(finTexture('#565c66', n, true), 1.5, metal);
  g.add(box(1.0, 0.18, 0.25, faceMats(alu, { 2: finsU(16), 4: finsU(16), 5: finsU(16) }), -0.4, T, -1.15));
  g.add(box(0.25, 0.18, 0.9, faceMats(alu, { 2: finsV(14), 0: finsU(14), 1: finsU(14) }), -0.85, T, -0.45));
  const chipset = surface(`chipset|${part.chipset}`, 0.45, 0.45, 'brushed', '#3a3e45', (c, w) => {
    c.fillStyle = '#9aa0a8';
    c.fillRect(w * 0.1, w * 0.7, w * 0.8, 3);
    print(c, part.chipset, w / 2, w * 0.45, w * 0.26, { color: '#d5d9de', align: 'center', maxWidth: w * 0.8 });
  });
  g.add(box(0.45, 0.08, 0.45, faceMats(alu, { 2: skin(chipset, 0.4, metal) }), 0.4, T, 0.9));
  const ioCover = surface(`io|${part.chipset}`, 0.25, 0.9, 'matte', '#1b1d21', (c, w, h) => {
    c.fillStyle = '#9aa0a8';
    c.fillRect(w * 0.82, h * 0.08, 3, h * 0.84);
    c.translate(w / 2, h / 2);
    c.rotate(-Math.PI / 2); // text runs along the long side
    print(c, part.chipset, 0, 0, w * 0.42, { color: '#d5d9de', align: 'center' });
  });
  const ioPorts = surface('io|ports', 0.9, 0.35, 'brushed', '#9da2a8', (c, w, h) => {
    c.fillStyle = '#0c0d0f';
    c.fillRect(w * 0.05, h * 0.2, w * 0.13, h * 0.3);                                               // HDMI
    for (let i = 0; i < 4; i++) c.fillRect(w * (0.24 + i * 0.09), h * 0.15, w * 0.06, h * 0.26);    // USB
    c.fillRect(w * 0.62, h * 0.15, w * 0.12, h * 0.42);                                             // LAN
    c.fillStyle = '#2f6fd6';
    for (let i = 0; i < 4; i++) c.fillRect(w * (0.25 + i * 0.09), h * 0.22, w * 0.04, h * 0.1);
    ['#7ed957', '#ff7eb6', '#5aa9ff'].forEach((jack, i) => disc(c, w * 0.82 + i * w * 0.055, h * 0.36, w * 0.02, jack)); // audio
  });
  g.add(box(0.25, 0.35, 0.9, faceMats(mat(0x1b1d21), { 1: skin(ioPorts, 0, metal), 2: skin(ioCover) }), -1.1, T, -0.7));

  // small parts: CMOS battery, SATA ports, capacitors
  g.add(cyl(0.1, 0.1, 0.03, steel, -0.25, T, 1.2), box(0.14, 0.07, 0.16, black, 1.13, T, 0.75), box(0.14, 0.07, 0.16, black, 1.13, T, 0.95));
  const can = [mat(0x1d1a2b), steel, steel];
  for (let i = 0; i < 5; i++) g.add(cyl(0.028, 0.028, 0.07, can, -0.64, T, -0.82 + i * 0.11, 12));
  for (const x of [-0.96, -0.88]) for (const z of [1.26, 1.34]) g.add(cyl(0.022, 0.022, 0.06, gold, x, T, z, 12));

  const debugLed = mat(0x330000, { emissive: 0x000000 });
  g.add(box(0.06, 0.03, 0.04, debugLed, 0.95, T, -1.3));

  g.userData = {
    debugLed,
    lever,
    leverClosed: 0,                             // arm flat beside the socket
    leverOpen: THREE.MathUtils.degToRad(-110),  // arm swung up and back
    socket: new THREE.Vector3(SX, T + 0.02, SZ),
    screws: BOARD_HOLES.map(([x, z]) => new THREE.Vector3(x, T, z)),
    ports: { main: new THREE.Vector3(1.12, T + 0.12, -0.2), cpu: new THREE.Vector3(-0.8, T + 0.1, -1.4) },
  };
  return g;
}

// ============================================================
// Parts
// ============================================================
// Processor: green substrate and a brushed lid with laser-etched brand, model and batch code
function makeCPU(part) {
  const g = new THREE.Group();
  const substrate = surface('cpu|pcb', 0.42, 0.42, 'pcb', '#1d5a34', (c, w) => {
    c.fillStyle = '#c9a94e'; // pin-1 triangle
    c.beginPath();
    c.moveTo(0, w);
    c.lineTo(w * 0.1, w);
    c.lineTo(0, w * 0.9);
    c.fill();
  });
  const lid = surface(`${part.id}|lid`, 0.36, 0.36, 'brushed', '#c2c6cb', (c, w, h, rand) => {
    const etch = { color: 'rgba(52,56,62,0.9)', align: 'center', maxWidth: w * 0.86 };
    print(c, part.brand, w / 2, h * 0.2, h * 0.17, etch);
    print(c, part.short, w / 2, h * 0.42, h * 0.13, etch);
    print(c, code(rand, 'AA 0000AAA'), w / 2, h * 0.63, h * 0.07, { ...etch, font: '' });
    print(c, code(rand, '0AA0000A00000'), w / 2, h * 0.73, h * 0.07, { ...etch, font: '' });
    print(c, `© ${part.brand}`, w * 0.08, h * 0.9, h * 0.06, { ...etch, align: 'left', font: '' });
    c.fillStyle = etch.color; // data-matrix square
    for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if (rand() < 0.5) c.fillRect(w * 0.8 + i * 5, h * 0.82 + j * 5, 5, 5);
  }, 900);
  const metal = { metalness: 0.75, roughness: 0.35 };
  g.add(box(0.42, 0.02, 0.42, faceMats(mat(0x1d5a34), { 2: skin(substrate, 0.2) })));
  g.add(box(0.36, 0.03, 0.36, faceMats(mat(0xc2c6cb, metal), { 2: skin(lid, 0.6, metal) }), 0, 0.02, 0));
  return g;
}

// Mounting bracket shared by both coolers: two crossed bars (four arms) under the
// heatsink and a post under every arm tip down to the board.
// in:  g – cooler Group; out: the four screw positions on the arm tips
function addCoolerMount(g) {
  const steel = mat(0x30333a, { metalness: 0.7, roughness: 0.4 });
  const R = 0.34;
  for (const turn of [-1, 1]) {
    const bar = box(2 * R * Math.SQRT2 + 0.1, 0.025, 0.08, steel);
    bar.rotation.y = (turn * Math.PI) / 4;
    g.add(bar);
  }
  const screws = [];
  for (const x of [-R, R]) for (const z of [-R, R]) {
    g.add(cyl(0.03, 0.03, 0.07, steel, x, -0.07, z, 12));
    screws.push(new THREE.Vector3(x, 0.025, z));
  }
  return screws;
}

// CPU cooler. kind 'stock': low round heatsink with a fan on top;
// kind 'tower': tall fin stack on heat pipes with a fan on its side.
// out: Group; userData.screws [4]
function makeCooler(part) {
  const g = new THREE.Group();
  const copper = mat(0xc77f45, { metalness: 0.5, roughness: 0.35 });
  const metal = { metalness: 0.7, roughness: 0.35 };
  const alu = mat(0xb9bec4, metal);
  const frame = mat(0x17181b, { roughness: 0.5, side: THREE.DoubleSide });
  g.userData.screws = addCoolerMount(g);

  if (part.kind === 'stock') {
    g.add(cyl(0.2, 0.2, 0.03, copper));
    g.add(cyl(0.3, 0.3, 0.2, [skin(finTexture('#b9bec4', 48), 2, metal), alu, alu], 0, 0.03, 0, 48));
    g.add(solid(new THREE.CylinderGeometry(0.31, 0.31, 0.1, 40, 1, true), frame, 0, 0.28, 0));
    const fan = makeFan(0.27, 0x2b2d31, part.brand);
    fan.position.y = 0.29;
    g.add(fan);
    return g;
  }

  // tower: contact block, four heat pipes, fin plates around a ribbed core, printed top cover
  g.add(box(0.44, 0.06, 0.44, copper), box(0.08, 0.05, 0.92, copper, 0, 0.06, 0));
  for (const z of [-0.42, -0.14, 0.14, 0.42]) g.add(cyl(0.028, 0.028, 1.4, copper, 0, 0.09, z, 12));
  g.add(box(0.4, 1.14, 1.14, skin(finTexture('#8a9099', 38, true), 1, metal), 0, 0.3, 0));
  for (let i = 0; i < 20; i++) g.add(box(0.45, 0.012, 1.2, alu, 0, 0.3 + i * 0.06, 0));
  const cover = surface(`${part.id}|top`, 0.47, 1.22, 'brushed', '#1d1f23', (c, w, h) => {
    c.translate(w / 2, h / 2);
    c.rotate(-Math.PI / 2); // text runs along the long side
    print(c, part.brand, 0, -w * 0.14, w * 0.3, { color: '#e6e9ed', align: 'center', maxWidth: h * 0.8 });
    print(c, part.short, 0, w * 0.2, w * 0.17, { color: '#9aa0a8', align: 'center', font: '', maxWidth: h * 0.8 });
  });
  g.add(box(0.47, 0.025, 1.22, faceMats(mat(0x1d1f23, metal), { 2: skin(cover, 0.3, metal) }), 0, 1.45, 0));

  // fan on the +x side blowing through the fins toward the rear of the case
  const FX = 0.36, FY = 0.87;
  for (const s of [-1, 1]) g.add(box(0.25, 0.07, 1.14, frame, FX, FY + s * 0.535 - 0.035, 0), box(0.25, 1.0, 0.07, frame, FX, FY - 0.5, s * 0.535));
  const duct = solid(new THREE.CylinderGeometry(0.51, 0.51, 0.25, 40, 1, true), frame, FX, FY, 0);
  duct.rotation.z = Math.PI / 2;
  const holder = new THREE.Group(); // turns the fan axis from +y to +x
  holder.rotation.z = -Math.PI / 2;
  holder.position.set(FX + 0.09, FY, 0);
  holder.add(makeFan(0.48, 0x2b2d31, part.brand));
  g.add(duct, holder);
  return g;
}

// Laptop memory (SO-DIMM), 0.7 long: a bare green PCB with gold contacts, memory
// chips and a sticker on both sides; no heat spreader and no LED strip
function makeSoDimm(part) {
  const g = new THREE.Group();
  const L = 0.7, H = 0.3, green = '#1f7a3d';
  const chips = [0.66, 0.86]; // chip centres along the texture, 0..1
  const pcb = surface(`${part.id}|sodimm`, L, H, 'pcb', green, (c, w, h, rand) => {
    c.fillStyle = '#c9a94e';
    for (let x = 6; x < w - 6; x += 5) if (Math.abs(x - w * 0.42) > 5) c.fillRect(x, h - 20, 3, 20); // contacts with the key notch
    for (const x of [0, w]) disc(c, x, h * 0.55, 9, '#060607');                                     // notches for the slot clips
    c.fillStyle = '#b9bdc2';
    for (const u of chips) for (let y = h * 0.14; y < h * 0.72; y += 6) c.fillRect((u - 0.085) * w, y, 0.17 * w, 3); // chip pins
    c.fillStyle = '#f4f4f1';
    c.fillRect(w * 0.04, h * 0.1, w * 0.5, h * 0.66); // sticker
    const ink = '#15161a';
    print(c, part.brand, w * 0.06, h * 0.21, h * 0.15, { color: ink, maxWidth: w * 0.26 });
    print(c, `${part.gb} GB`, w * 0.52, h * 0.21, h * 0.15, { color: ink, align: 'right' });
    print(c, `${part.ram}-${part.mhz} SO-DIMM`, w * 0.06, h * 0.37, h * 0.085, { color: ink, font: '', maxWidth: w * 0.46 });
    barcode(c, w * 0.07, h * 0.48, w * 0.28, h * 0.14, rand);
    print(c, code(rand, 'AA00A0000'), w * 0.06, h * 0.7, h * 0.06, { color: ink, font: '' });
    print(c, 'CE', w * 0.52, h * 0.58, h * 0.13, { color: ink, align: 'right', font: 'italic bold' });
  });
  const chip = surface('ram|chip', 0.14, 0.18, 'plain', '#141517', (c, w, h, rand) => {
    disc(c, w * 0.16, h * 0.86, 3, '#5b5f64');
    for (const [y, pattern] of [[0.3, 'AA0A'], [0.5, '0AA00A'], [0.7, '000A']]) {
      print(c, code(rand, pattern), w / 2, h * y, h * 0.13, { color: '#8d9299', align: 'center', font: '' });
    }
  });
  const board = skin(pcb, 0.2);
  g.add(box(0.012, H, L, faceMats(mat(green), { 0: board, 1: board })));
  const black = mat(0x141517, { roughness: 0.4 });
  // the +x face shows the texture running toward -z, the -x face toward +z
  for (const s of [-1, 1]) {
    for (const u of chips) g.add(box(0.008, 0.18, 0.14, faceMats(black, { [s > 0 ? 0 : 1]: skin(chip, 0, { roughness: 0.4 }) }), s * 0.01, 0.08, s * (0.5 - u) * L));
  }
  return g;
}

// Memory stick. Desktop DIMM (1.33 long): PCB with gold contacts, printed heat
// spreader, LED strip on top (userData.led, dark until the caller lights it);
// part.form 'SO-DIMM' gives the short laptop module instead.
function makeRAM(part) {
  if (part.form === 'SO-DIMM') return makeSoDimm(part);
  const g = new THREE.Group();
  const light = part.ram === 'DDR5';
  const base = light ? '#d3d6da' : '#1e1f22', ink = light ? '#1d1f23' : '#e6e9ed';
  const pcb = surface('ram|pcb', 1.33, 0.3, 'pcb', '#16241c', (c, w, h) => {
    c.fillStyle = '#c9a94e';
    for (let x = 8; x < w - 8; x += 6) if (Math.abs(x - w * 0.52) > 6) c.fillRect(x, h - 22, 4, 22); // contacts with the key notch
  });
  const spreader = surface(`${part.id}|spreader`, 1.33, 0.24, 'brushed', base, (c, w, h, rand) => {
    c.fillStyle = tone(base, light ? -0.25 : 0.25); // slanted stripes at both ends
    for (const x of [0.03, 0.06, 0.92, 0.95]) {
      c.beginPath();
      c.moveTo(w * x, h);
      c.lineTo(w * (x + 0.04), 0);
      c.lineTo(w * (x + 0.055), 0);
      c.lineTo(w * (x + 0.015), h);
      c.fill();
    }
    print(c, part.brand, w * 0.14, h * 0.36, h * 0.36, { color: ink, font: 'italic bold', maxWidth: w * 0.26 });
    print(c, `${part.ram}  ${part.mhz} MHz`, w * 0.14, h * 0.74, h * 0.17, { color: ink, font: '' });
    print(c, `${part.gb} GB`, w * 0.62, h * 0.5, h * 0.5, { color: ink, align: 'center', maxWidth: w * 0.3 });
    barcode(c, w * 0.78, h * 0.3, w * 0.1, h * 0.3, rand);
    print(c, code(rand, 'AA00A0000'), w * 0.83, h * 0.76, h * 0.1, { color: ink, align: 'center', font: '' });
  });
  const board = skin(pcb, 0.2);
  const sides = skin(spreader, 0.3, { metalness: 0.5, roughness: 0.4 });
  g.add(box(0.012, 0.3, 1.33, faceMats(mat(0x16241c), { 0: board, 1: board })));
  g.add(box(0.04, 0.235, 1.33, faceMats(mat(base, { metalness: 0.5, roughness: 0.4 }), { 0: sides, 1: sides }), 0, 0.065, 0));
  const led = box(0.045, 0.035, 1.28, mat(0x222222, { emissive: 0x000000 }), 0, 0.3, 0);
  led.userData.led = true;
  g.add(led);
  return g;
}

// Capacity of a drive as printed on its label; in: gigabytes
function capacityText(gb) {
  return gb >= 1000 ? `${+(gb / 1000).toFixed(1)} TB` : `${gb} GB`;
}

// 2.5-inch SATA SSD, 1.0 × 0.07 × 0.7: a flat metal case with a label sticker on
// top and the SATA connector on the -x end. It has no place on the board.
// out: Group; userData.screws [] (nothing to screw)
function makeSataSSD(part) {
  const g = new THREE.Group();
  const W = 1.0, H = 0.07, D = 0.7;
  const metal = { metalness: 0.6, roughness: 0.4 };
  const top = surface(`${part.id}|label`, W, D, 'brushed', '#3a3e45', (c, w, h, rand) => {
    for (const x of [0.05, 0.95]) for (const y of [0.07, 0.93]) disc(c, w * x, h * y, 7, '#15161a'); // case screws
    c.fillStyle = '#e8e9eb';
    c.fillRect(w * 0.1, h * 0.12, w * 0.8, h * 0.76); // sticker
    c.fillStyle = '#d63a2f';
    c.fillRect(w * 0.1, h * 0.12, w * 0.8, h * 0.07);
    const ink = '#15161a';
    print(c, part.brand, w * 0.14, h * 0.32, h * 0.15, { color: ink, maxWidth: w * 0.42 });
    print(c, capacityText(part.gb), w * 0.86, h * 0.32, h * 0.15, { color: ink, align: 'right', maxWidth: w * 0.28 });
    print(c, part.short, w * 0.14, h * 0.46, h * 0.075, { color: ink, font: '', maxWidth: w * 0.7 });
    print(c, 'SATA III  6 Gb/s  2.5" SSD', w * 0.14, h * 0.56, h * 0.055, { color: '#5b5f66', font: '' });
    barcode(c, w * 0.15, h * 0.67, w * 0.34, h * 0.1, rand);
    print(c, code(rand, 'S0AA0000000'), w * 0.14, h * 0.83, h * 0.04, { color: ink, font: '' });
    print(c, 'CE', w * 0.86, h * 0.72, h * 0.11, { color: ink, align: 'right', font: 'italic bold' });
    print(c, '5V  1.5A', w * 0.86, h * 0.83, h * 0.04, { color: ink, align: 'right', font: '' });
  });
  g.add(box(W, H, D, faceMats(mat(0x3a3e45, metal), { 2: skin(top, 0.3, metal) })));
  g.add(box(0.02, 0.03, 0.42, faceMats(mat(0x0c0d0f), { 1: skin(slotTexture('#0c0d0f', false)) }), -W / 2 - 0.01, 0.015, -0.08)); // SATA data + power
  g.userData.screws = [];
  return g;
}

// SSD. M.2 stick: PCB with contacts on the -x end and a screw notch on the +x
// end, label on top; part.form '2.5"' gives the SATA drive instead.
// out: Group; userData.screws [1] (M.2), [] (2.5")
function makeSSD(part) {
  if (part.form === '2.5"') return makeSataSSD(part);
  const g = new THREE.Group();
  const capacity = capacityText(part.gb);
  const accent = { 3: '#8a9099', 4: '#2f6fd6', 5: '#d63a2f' }[part.gen];
  const pcb = surface('ssd|pcb', 0.8, 0.22, 'pcb', '#16241c', (c, w, h) => {
    c.fillStyle = '#c9a94e';
    for (let y = 4; y < h - 4; y += 5) if (Math.abs(y - h * 0.3) > 5) c.fillRect(0, y, 16, 3); // contacts with the key notch
    c.fillStyle = '#141517';
    c.fillRect(w * 0.05, h * 0.2, w * 0.1, h * 0.6);                                           // controller chip
    disc(c, w, h / 2, h * 0.22, '#c2c6cb');                                                    // screw notch
    disc(c, w, h / 2, h * 0.11, '#060607');
  });
  const label = surface(`${part.id}|label`, 0.56, 0.18, 'plain', '#101114', (c, w, h, rand) => {
    c.fillStyle = accent;
    c.fillRect(0, 0, 8, h);
    print(c, part.brand, 20, h * 0.26, h * 0.3, { maxWidth: w * 0.34 });
    print(c, part.short, 20, h * 0.58, h * 0.2, { color: '#c9cdd2', font: '', maxWidth: w * 0.42 });
    print(c, `NVMe PCIe Gen${part.gen} M.2 2280`, 20, h * 0.84, h * 0.13, { color: '#8a9099', font: '' });
    print(c, capacity, w * 0.75, h * 0.3, h * 0.3, { align: 'right', maxWidth: w * 0.26 });
    barcode(c, w * 0.78, h * 0.18, w * 0.18, h * 0.4, rand);
    print(c, code(rand, 'S0AA0000000'), w * 0.96, h * 0.82, h * 0.12, { color: '#8a9099', align: 'right', font: '' });
  });
  g.add(box(0.8, 0.02, 0.22, faceMats(mat(0x16241c), { 2: skin(pcb, 0.2) })));
  g.add(box(0.56, 0.006, 0.18, faceMats(mat(0x101114), { 2: skin(label) }), -0.02, 0.02, 0));
  g.userData.screws = [new THREE.Vector3(0.39, 0.02, 0)];
  return g;
}

// Graphics card standing on the board; origin = centre of the PCIe connector.
// Shroud accent colour from part.color, model name on the top edge and backplate.
// out: Group; userData.screws [2] on the bracket tab, userData.ports.power
//      (the place on the top edge, also on a card without a socket)
function makeGPU(part) {
  const g = new THREE.Group();
  const { len, thick, fans } = part;
  const start = -0.55;                 // card edge next to the bracket, relative to the connector
  const cx = start + len / 2, back = 0.02;
  const dark = '#1b1d21', accent = tone(part.color);
  const spacing = len / fans, radius = Math.min(0.42, spacing * 0.45);
  const metal = { metalness: 0.6, roughness: 0.4 };

  const front = surface(`${part.id}|shroud`, len, 0.95, 'matte', dark, (c, w, h) => {
    c.fillStyle = accent; // slanted accent strips between the fans
    for (let i = 0; i <= fans; i++) {
      const x = (i / fans) * w;
      c.beginPath();
      c.moveTo(x - 30, h);
      c.lineTo(x + 10, 0);
      c.lineTo(x + 26, 0);
      c.lineTo(x - 14, h);
      c.fill();
    }
    for (let i = 0; i < fans; i++) { // fan wells with an accent ring
      const x = (i + 0.5) * spacing * PX;
      disc(c, x, h / 2, (radius + 0.045) * PX, accent);
      disc(c, x, h / 2, (radius + 0.025) * PX, '#08090a');
    }
  });
  const edge = surface(`${part.id}|edge`, len, thick, 'matte', dark, (c, w, h) => {
    c.fillStyle = accent;
    c.fillRect(0, h * 0.82, w, h * 0.08);
    print(c, part.short, 0.08 * PX, h * 0.42, Math.min(h * 0.5, 0.2 * PX), { color: '#e6e9ed', maxWidth: w - PX });
    print(c, part.brand, w - 0.72 * PX, h * 0.42, Math.min(h * 0.28, 0.1 * PX), { color: accent, align: 'right' });
  });
  const plate = surface(`${part.id}|back`, len, 1.0, 'brushed', '#2a2d32', (c, w, h) => {
    c.fillStyle = accent;
    c.fillRect(w * 0.08, h * 0.66, w * 0.84, 6);
    print(c, part.short, w / 2, h * 0.45, h * 0.24, { color: '#d5d9de', align: 'center', maxWidth: w * 0.84 });
    print(c, part.brand, w / 2, h * 0.78, h * 0.1, { color: accent, align: 'center' });
  });
  const bracket = surface('gpu|bracket', 0.36, 1.1, 'brushed', '#b4b9bf', (c, w, h) => {
    c.fillStyle = '#0c0d0f';
    for (let i = 0; i < 3; i++) c.fillRect(w * 0.14, h * (0.5 + i * 0.13), w * 0.26, h * 0.085);   // display outputs
    for (let x = w * 0.56; x < w * 0.9; x += 14) for (let y = h * 0.14; y < h * 0.86; y += 14) c.fillRect(x, y, 8, 8); // vents
  });

  g.add(box(len, 1.0, 0.03, mat(0x16241c), cx, 0, 0));                                                   // PCB
  g.add(box(0.85, 0.07, 0.034, mat(0xc9a94e, { metalness: 0.5, roughness: 0.35 }), 0, 0, 0));            // edge connector
  g.add(box(len, 1.0, 0.02, faceMats(mat(0x2a2d32, metal), { 5: skin(plate, 0, metal) }), cx, 0.07, -0.025)); // backplate
  g.add(box(len, 0.95, thick, faceMats(mat(dark), { 2: skin(edge), 4: skin(front) }), cx, 0.12, back + thick / 2)); // shroud
  const duct = mat(0x0b0c0e, { side: THREE.DoubleSide });
  for (let i = 0; i < fans; i++) {
    const holder = new THREE.Group(); // turns the fan axis from +y to +z, out of the shroud
    holder.rotation.x = Math.PI / 2;
    holder.position.set(start + spacing * (i + 0.5), 0.595, back + thick + 0.02);
    holder.add(makeFan(radius, 0x2b2d31, part.brand), solid(new THREE.CylinderGeometry(radius + 0.02, radius + 0.02, 0.05, 40, 1, true), duct, 0, 0, 0));
    g.add(holder);
  }

  // bracket with the tab that is screwed to the case
  const steel = mat(0xb4b9bf, { metalness: 0.75, roughness: 0.35 });
  g.add(box(0.04, 1.1, 0.36, faceMats(steel, { 1: skin(bracket, 0, { metalness: 0.75, roughness: 0.35 }) }), start - 0.05, 0, 0.12));
  g.add(box(0.2, 0.02, 0.36, steel, start - 0.13, 1.08, 0.12));
  const powerX = start + len - 0.45, powerZ = back + thick / 2;
  // power socket on the top edge: 8-pin, 16-pin, or none on a card fed by the slot alone
  if (part.conn !== 'none') {
    g.add(box(0.3, 0.02, 0.12, faceMats(mat(0x141517), { 2: skin(pinTexture(part.conn === '16pin' ? 6 : 4, 2)) }), powerX, 1.07, powerZ));
  }
  g.userData.screws = [new THREE.Vector3(start - 0.17, 1.1, 0.03), new THREE.Vector3(start - 0.17, 1.1, 0.21)];
  g.userData.ports = { power: new THREE.Vector3(powerX, 1.09, powerZ) };
  return g;
}

// ATX power supply, 150 × 86 × 140 mm. Fan on top, cable sockets on the front
// (-z, toward the board), mains inlet and rocker switch at the top of the rear
// face (+z), spec label with the wattage on the +x side.
// part.form 'SFX' gives the same unit at 4/5 of the size (small form factor).
// out: Group; userData: screws [4], ports { main, cpu, gpu, wall },
//      switch + switchOn / switchOff
function makePSU(part) {
  const g = new THREE.Group(), unit = new THREE.Group();
  const W = 1.5, H = 0.86, D = 1.4;
  const k = part.form === 'SFX' ? 0.8 : 1; // size of the unit
  const paint = '#1c1d20';
  const badge = { Bronze: '#b0703c', Silver: '#c2c6cb', Gold: '#d4af37', Platinum: '#dfe6ea', Titanium: '#8b9aa3' }[part.rating] ?? '#c2c6cb';
  const corners = [-1, 1].flatMap(sx => [-1, 1].map(sz => [sx * 0.66, sz * 0.61]));
  const IX = 0.38, SX = 0.02, RY = 0.75; // inlet x, switch x, height of both on the rear face

  const label = surface(`${part.id}|label`, D, H, 'matte', paint, (c, w, h, rand) => {
    const m = 22, ink = '#15161a';
    c.fillStyle = '#e8e9eb';
    c.fillRect(m, m, w - 2 * m, h - 2 * m);
    print(c, part.brand, m + 14, m + 30, 34, { color: ink, maxWidth: w * 0.45 });
    print(c, part.name, m + 14, m + 62, 17, { color: ink, font: '', maxWidth: w * 0.5 });
    print(c, `${part.watts}W`, w - m - 14, m + 36, 56, { color: ink, align: 'right' });
    c.fillStyle = badge;
    c.fillRect(w - m - 170, m + 70, 156, 26);
    print(c, `80 PLUS ${part.rating}`.toUpperCase(), w - m - 92, m + 84, 15, { color: ink, align: 'center', maxWidth: 148 });
    const rows = [['DC OUTPUT', '+3.3V', '+5V', '+12V', '-12V', '+5Vsb'],
      ['MAX CURRENT', '20A', '20A', `${Math.floor(part.watts / 12)}A`, '0.3A', '3A'],
      ['MAX POWER', '120W', '', `${part.watts}W`, '3.6W', '15W']];
    const top = m + 108, rowH = 30, colW = (w - 2 * m - 28) / 7;
    c.strokeStyle = ink;
    c.lineWidth = 1.5;
    rows.forEach((row, r) => row.forEach((cell, i) => {
      const x = m + 14 + (i ? (i + 1) * colW : 0), cw = i ? colW : 2 * colW;
      c.strokeRect(x, top + r * rowH, cw, rowH);
      print(c, cell, x + cw / 2, top + (r + 0.5) * rowH, 14, { color: ink, align: 'center', font: r && i ? '' : 'bold' });
    }));
    print(c, 'AC INPUT  100-240V~  10A  50-60Hz', m + 14, h - m - 78, 15, { color: ink });
    print(c, `S/N ${code(rand, 'AA00000000A0')}`, m + 14, h - m - 22, 13, { color: ink, font: '' });
    barcode(c, m + 18, h - m - 60, 190, 24, rand);
    print(c, 'CE', w - m - 60, h - m - 44, 34, { color: ink, align: 'center', font: 'italic bold' });
  });
  const logo = surface(`${part.id}|logo`, D, H, 'matte', paint, (c, w, h) => {
    c.fillStyle = badge;
    c.fillRect(0, h * 0.68, w, 8);
    print(c, part.brand, w / 2, h * 0.34, h * 0.24, { color: '#e6e9ed', align: 'center', maxWidth: w * 0.84 });
    print(c, `${part.watts}W`, w / 2, h * 0.56, h * 0.14, { color: badge, align: 'center' });
  });
  const top = surface(`${part.id}|top`, W, D, 'matte', paint, (c, w, h) => {
    disc(c, w / 2, h / 2, 0.54 * PX, '#2a2c30');
    disc(c, w / 2, h / 2, 0.51 * PX, '#070708');
    for (const [x, z] of corners) disc(c, (x + W / 2) * PX, (z + D / 2) * PX, 0.035 * PX, '#070708');
    print(c, `${part.watts}W`, 0.14 * PX, h - 0.085 * PX, 0.13 * PX, { color: '#e6e9ed' });
    print(c, `80 PLUS ${part.rating}`.toUpperCase(), 0.14 * PX + 0.5 * PX, h - 0.08 * PX, 0.055 * PX, { color: badge });
    print(c, part.brand, 0.14 * PX, 0.085 * PX, 0.075 * PX, { color: '#9aa0a8', maxWidth: 0.36 * PX });
  });
  const rear = surface('psu|rear', W, H, 'mesh', '#26282c', (c, w) => {
    c.fillStyle = paint; // solid strip that carries the inlet and the switch
    c.fillRect(0, 0, w, 0.29 * PX);
    print(c, 'I = ON   O = OFF', (SX + W / 2) * PX, 0.255 * PX, 0.03 * PX, { color: '#9aa0a8', align: 'center', font: '' });
    print(c, '100-240V~ 50/60Hz', (IX + W / 2) * PX, 0.255 * PX, 0.03 * PX, { color: '#9aa0a8', align: 'center', font: '' });
  });
  const front = surface('psu|front', W, H, 'matte', paint, (c, w, h) => { // seen from -z: canvas x runs toward -x
    const X = x => (W / 2 - x) * PX, Y = y => (H - y) * PX;
    const names = { color: '#c9cdd2', align: 'center', font: '' };
    print(c, 'M/B', X(0.4), Y(0.83), 0.04 * PX, names);
    print(c, 'CPU', X(-0.4), Y(0.64), 0.04 * PX, names);
    print(c, 'PCI-E', X(0), Y(0.39), 0.04 * PX, names);
    c.strokeStyle = '#5b5f66';
    c.strokeRect(0.05 * PX, 0.05 * PX, w - 0.1 * PX, h - 0.1 * PX);
  });
  const body = { metalness: 0.4, roughness: 0.55 };
  unit.add(box(W, H, D, faceMats(mat(paint, body), { 0: skin(label), 1: skin(logo, 0, body), 2: skin(top, 0, body), 4: skin(rear, 0.6, body), 5: skin(front, 0, body) })));

  // fan under a wire guard
  const fan = makeFan(0.48, 0x2b2d31, part.brand);
  fan.position.y = H + 0.02;
  const guard = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), skin(grillTexture(), 0, { transparent: true, alphaTest: 0.4, metalness: 0.7, roughness: 0.35 }));
  guard.rotation.x = -Math.PI / 2;
  guard.position.y = H + 0.045;
  unit.add(fan, guard);

  // cable sockets on the front face
  const black = mat(0x0c0d0f, { roughness: 0.5 });
  const socket = (w, h, x, y, cols, rows) => box(w, h, 0.01, faceMats(black, { 5: skin(pinTexture(cols, rows)) }), x, y - h / 2, -D / 2 - 0.005);
  unit.add(socket(0.12, 0.5, 0.4, 0.55, 2, 12), socket(0.3, 0.12, -0.4, 0.55, 4, 2), socket(0.3, 0.12, 0, 0.3, 4, 2));

  // mains inlet (C14) and rocker switch on the strip of the rear face that
  // stays above the 0.7 high case wall
  const inlet = surface('psu|inlet', 0.34, 0.21, 'plain', '#0c0d0f', (c, w, h) => {
    c.fillStyle = '#26282c';
    c.beginPath(); // recess with two cut corners
    c.moveTo(w * 0.1, h * 0.86);
    c.lineTo(w * 0.1, h * 0.36);
    c.lineTo(w * 0.22, h * 0.14);
    c.lineTo(w * 0.78, h * 0.14);
    c.lineTo(w * 0.9, h * 0.36);
    c.lineTo(w * 0.9, h * 0.86);
    c.fill();
    c.fillStyle = '#c2c6cb';
    for (const [x, y] of [[0.3, 0.52], [0.5, 0.36], [0.7, 0.52]]) c.fillRect(w * x - 4, h * y, 8, h * 0.26); // three pins
  });
  const rockerFace = surface('psu|rocker', 0.13, 0.17, 'plain', '#c1201c', (c, w, h) => {
    c.fillStyle = '#fff';
    c.fillRect(w / 2 - 3, h * 0.12, 6, h * 0.24);  // I
    c.strokeStyle = '#fff';
    c.lineWidth = 5;
    c.beginPath();
    c.arc(w / 2, h * 0.74, h * 0.11, 0, Math.PI * 2); // O
    c.stroke();
  });
  unit.add(box(0.34, 0.21, 0.02, faceMats(black, { 4: skin(inlet) }), IX, RY - 0.105, D / 2 + 0.01));
  unit.add(box(0.2, 0.21, 0.02, black, SX, RY - 0.105, D / 2 + 0.01));
  // rocker: pivot Group on the switch axis, the red paddle is its child (parent-child)
  const rocker = new THREE.Group();
  rocker.position.set(SX, RY, D / 2 + 0.02);
  const red = mat(0xc1201c, { roughness: 0.35 });
  rocker.add(box(0.13, 0.17, 0.04, faceMats(red, { 4: skin(rockerFace, 0, { roughness: 0.35 }) }), 0, -0.085, 0));
  unit.add(rocker);

  // the scale sits on an inner group, because callers scale the part itself;
  // the positions handed out shrink with it
  unit.scale.setScalar(k);
  g.add(unit);
  const at = (x, y, z) => new THREE.Vector3(x, y, z).multiplyScalar(k);
  g.userData = {
    screws: corners.map(([x, z]) => at(x, H, z)),
    ports: {
      main: at(0.4, 0.55, -D / 2 - 0.01),
      cpu: at(-0.4, 0.55, -D / 2 - 0.01),
      gpu: at(0, 0.3, -D / 2 - 0.01),
      wall: at(IX, RY, D / 2 + 0.02),
    },
    switch: rocker,
    switchOn: -0.2,  // "I" (top) pressed in
    switchOff: 0.2,  // "O" (bottom) pressed in
  };
  rocker.rotation.x = g.userData.switchOff;
  return g;
}

// Builds the model of a catalog part.
// in:  part – { type: 'board'|'cpu'|'cooler'|'ram'|'ssd'|'gpu'|'psu', ... }
// out: Group with the userData described at each builder
export function makePart(part) {
  const builders = { board: makeBoard, cpu: makeCPU, cooler: makeCooler, ram: makeRAM, ssd: makeSSD, gpu: makeGPU, psu: makePSU };
  return builders[part.type](part);
}

// ============================================================
// Assembly items: screw, thermal paste, cable plugs
// ============================================================
// Screw standing on its tip: threaded shaft and a cross-slot pan head.
// out: Group, origin at the tip, axis +y, 0.12 tall; userData.head = height of
//      the head (the shaft below it sinks into the hole)
export function makeScrew() {
  const g = new THREE.Group();
  const steel = { metalness: 0.6, roughness: 0.3 };
  const plain = mat(0xd5d9de, steel);
  const head = canvasTexture('screw|head', 64, 64, c => {
    c.fillStyle = '#d5d9de';
    c.fillRect(0, 0, 64, 64);
    c.fillStyle = '#1a1b1e';
    c.fillRect(27, 10, 10, 44);
    c.fillRect(10, 27, 44, 10);
  });
  g.add(cyl(0.018, 0.012, 0.09, [skin(finTexture('#c2c6cb', 10, true), 1.5, steel), plain, plain], 0, 0, 0, 10));
  g.add(cyl(0.034, 0.042, 0.03, [plain, skin(head, 1, steel), plain], 0, 0.09, 0, 16));
  g.userData.head = 0.03;
  return g;
}

// Blob of thermal paste for the CPU lid.
// out: Mesh, origin at the bottom centre, 0.14 wide (the caller scales it up from 0)
export function makePaste() {
  const dome = new THREE.SphereGeometry(0.07, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.4, 1);
  return solid(dome, mat(0xd2d5d9, { roughness: 0.35 }), 0, 0, 0);
}

// Footprint, pin grid, colours and print of the three PSU cable plugs
const PLUGS = {
  main: { w: 0.12, d: 0.5, cols: 2, rows: 12, color: '#17181b', ink: '#c9cdd2', text: 'ATX 24' },
  cpu: { w: 0.3, d: 0.12, cols: 4, rows: 2, color: '#e3dccb', ink: '#30343a', text: 'CPU' },
  gpu: { w: 0.3, d: 0.12, cols: 4, rows: 2, color: '#1f4fbf', ink: '#ffffff', text: 'PCI-E' },
};

// Cable plug. kind 'main' (24-pin, long along z like the board socket), 'cpu'
// (8-pin, cream), 'gpu' (8-pin, blue), 'wall' (mains C13 for the PSU inlet),
// 'mains' (round two-pin plug for a wall outlet or the power strip).
// out: Group, origin at the mating face, plugs downward (-y); the cable
//      starts at the top of its back
export function makePlug(kind) {
  const g = new THREE.Group();
  if (kind === 'mains') {
    const rubber = mat(0x1d1f23, { roughness: 0.7 });
    const pin = mat(0xc2c6cb, { metalness: 0.6, roughness: 0.3 });
    g.add(cyl(0.17, 0.18, 0.16, rubber), cyl(0.05, 0.11, 0.12, rubber, 0, 0.16, 0, 16));
    for (const x of [-0.095, 0.095]) g.add(cyl(0.024, 0.024, 0.19, pin, x, -0.19, 0, 12));
    return g;
  }
  if (kind === 'wall') {
    const rubber = mat(0x1d1f23, { roughness: 0.7 });
    const side = skin(surface('plug|wall', 0.3, 0.26, 'matte', '#1d1f23', (c, w, h) => {
      c.fillStyle = '#0c0d0f';
      for (let i = 0; i < 6; i++) c.fillRect(w * 0.15, h * (0.3 + i * 0.08), w * 0.7, 3); // grip ribs
    }), 0.5, { roughness: 0.7 });
    g.add(box(0.3, 0.26, 0.18, faceMats(rubber, { 4: side, 5: side })), box(0.2, 0.08, 0.14, rubber, 0, 0.26, 0),
      cyl(0.045, 0.07, 0.12, rubber, 0, 0.34, 0, 16));
    return g;
  }
  const { w, d, cols, rows, color, ink, text } = PLUGS[kind];
  const body = mat(color, { roughness: 0.5 });
  const side = skin(surface(`plug|${kind}`, Math.max(w, d), 0.2, 'matte', color, (c, cw, ch) => {
    print(c, text, cw / 2, ch / 2, ch * 0.4, { color: ink, align: 'center', maxWidth: cw * 0.9 });
  }), 0, { roughness: 0.5 });
  const wide = w > d; // long along x: print on the +z side, latch on -z; otherwise print on -x, latch on +x
  g.add(box(w, 0.2, d, faceMats(body, { 2: skin(pinTexture(cols, rows, color)), [wide ? 4 : 1]: side })));
  g.add(wide ? box(0.08, 0.16, 0.025, body, 0, 0.05, -d / 2 - 0.0125) : box(0.025, 0.16, 0.08, body, w / 2 + 0.0125, 0.05, 0)); // latch
  g.add(box(w * 0.8, 0.06, d * 0.8, mat(0x0c0d0f, { roughness: 0.8 }), 0, 0.2, 0));                                           // cable sleeve
  return g;
}

// ============================================================
// Power strip, wall outlet and delivery box
// ============================================================
// White power strip lying on the desk along z: four sockets, a lit rocker at
// the near end and the PC's mains plug sitting in the second socket.
// out: Group "powerStrip", origin bottom centre, 0.6 × 0.4 × 2.6;
//      userData.port = top of the mains plug, where the cable to the PSU starts
export function makePowerStrip() {
  const g = new THREE.Group();
  g.name = 'powerStrip';
  const W = 0.6, H = 0.4, L = 2.6, white = '#e6e6e2';
  const sockets = [-0.95, -0.45, 0.05, 0.55], SWITCH = 0.95;
  const top = surface('strip|top', W, L, 'matte', white, (c, w) => {
    const Z = z => (z + L / 2) * PX;
    for (const z of sockets) {
      disc(c, w / 2, Z(z), 0.215 * PX, '#c9c9c4');
      const well = c.createRadialGradient(w / 2, Z(z), 0, w / 2, Z(z), 0.2 * PX);
      well.addColorStop(0, '#b4b4af');
      well.addColorStop(0.85, '#a3a39e');
      well.addColorStop(1, '#7d7d78');
      disc(c, w / 2, Z(z), 0.2 * PX, well);
      for (const s of [-1, 1]) disc(c, w / 2 + s * 0.095 * PX, Z(z), 0.024 * PX, '#111');
      disc(c, w / 2, Z(z) - 0.1 * PX, 0.022 * PX, '#d9dce0'); // earth pin
    }
    print(c, '16A  250V~', w / 2, Z(1.19), 0.06 * PX, { color: '#8a8a85', align: 'center' });
  });
  const plastic = { roughness: 0.45 };
  g.add(box(W, H, L, faceMats(mat(white, plastic), { 2: skin(top, 0.3, plastic) })));
  g.add(box(0.28, 0.02, 0.2, mat(0x1a1b1e), 0, H, SWITCH));
  const rocker = box(0.22, 0.04, 0.14, mat(0xff5a36, { emissive: 0xff3b1f, emissiveIntensity: 0.7, roughness: 0.3 }), 0, H + 0.005, SWITCH);
  rocker.rotation.x = 0.12;
  const boot = cyl(0.08, 0.05, 0.16, mat(0x1d1f23, { roughness: 0.7 }), 0, H / 2 - 0.08, -L / 2 - 0.08, 16); // strain relief of the strip's own lead
  boot.rotation.x = Math.PI / 2;
  const plug = makePlug('mains');
  plug.position.set(0, H, sockets[1]);
  g.add(rocker, boot, plug);
  g.userData.port = new THREE.Vector3(0, H + 0.28, sockets[1]);
  return g;
}

// White wall socket of the Slovak / Czech kind (type E): a square plate with a
// round recess, two holes and the earth pin standing out of it.
// out: Group "wallOutlet", 0.9 × 0.9 × 0.08, origin at the centre of its back
//      (the wall face), facing +z; userData.port = centre of the recess floor,
//      where the mating face of a plug sits (turn the plug so its -y points to -z)
export function makeWallOutlet() {
  const g = new THREE.Group();
  g.name = 'wallOutlet';
  const S = 0.9, T = 0.08, FLOOR = 0.025, R = 0.22; // plate side, depth, recess floor, recess radius
  const white = mat(0xf2f2ee, { roughness: 0.4 });
  const cover = roundedRect(0.66, 0.66, 0.06); // raised middle with the recess cut out
  cover.holes.push(new THREE.Path().absarc(0, 0, R, 0, Math.PI * 2, true));
  const raised = plate(cover, T - FLOOR, white);
  raised.position.z = FLOOR;
  const floor = surface('outlet|floor', 2 * R, 2 * R, 'plain', '#e4e4df', (c, w) => {
    const shade = c.createRadialGradient(w / 2, w / 2, w * 0.3, w / 2, w / 2, w / 2);
    shade.addColorStop(0, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(0,0,0,0.3)');
    c.fillStyle = shade;
    c.fillRect(0, 0, w, w);
    for (const s of [-1, 1]) {
      disc(c, w / 2 + s * 0.095 * PX, w / 2, 0.034 * PX, '#c9c9c4');
      disc(c, w / 2 + s * 0.095 * PX, w / 2, 0.026 * PX, '#0a0a0b');
    }
  });
  const bottom = solid(new THREE.CircleGeometry(R, 40), skin(floor, 0, { roughness: 0.4 }), 0, 0, FLOOR + 0.001);
  const earth = cyl(0.024, 0.024, 0.05, mat(0xc2c6cb, { metalness: 0.6, roughness: 0.3 }), 0, 0, 0, 12);
  earth.rotation.x = Math.PI / 2;
  earth.position.set(0, 0.1, FLOOR + 0.025);
  g.add(plate(roundedRect(S, S, 0.07), FLOOR, white), raised, bottom, earth);
  g.userData.port = new THREE.Vector3(0, 0, FLOOR);
  return g;
}

// Cardboard delivery box, 3 × 1.8 × 2.4, origin bottom centre. Each of the four
// top flaps hangs on a pivot Group placed on its hinge edge (parent-child); the
// tape and the shipping label are children of the outer flaps and move with them.
// out: { group, setOpen(k) } – k from 0 (closed) to 1 (open): the long outer
//      flaps swing out first, the short inner flaps follow
export function makeDeliveryBox() {
  const group = new THREE.Group();
  group.name = 'deliveryBox';
  const W = 3, H = 1.8, D = 2.4, T = 0.03;
  const paper = '#b98d58', ink = 'rgba(64,38,16,0.85)';
  const rough = { roughness: 0.9, metalness: 0 };
  const plain = skin(surface('box|plain', 2.4, 1.8, 'cardboard', paper), 0.4, rough);
  const printed = skin(surface('box|front', W, H, 'cardboard', paper, (c, w, h) => {
    print(c, 'PC BUILDER 3D', w * 0.06, h * 0.3, h * 0.17, { color: ink, maxWidth: w * 0.6 });
    print(c, 'computer parts', w * 0.06, h * 0.46, h * 0.075, { color: ink, font: 'italic' });
    c.fillStyle = ink;
    for (const x of [0.76, 0.88]) { // two "this side up" arrows
      c.beginPath();
      c.moveTo(w * x, h * 0.14);
      c.lineTo(w * (x + 0.045), h * 0.3);
      c.lineTo(w * (x - 0.045), h * 0.3);
      c.fill();
      c.fillRect(w * x - 12, h * 0.3, 24, h * 0.2);
    }
    c.fillRect(w * 0.7, h * 0.54, w * 0.24, 8);
    c.strokeStyle = ink;
    c.lineWidth = 6;
    c.strokeRect(w * 0.04, h * 0.1, w * 0.92, h * 0.8);
  }), 0.4, rough);
  const label = skin(surface('box|label', 1.0, 0.7, 'plain', '#f4f4f1', (c, w, h, rand) => {
    c.fillStyle = '#15161a';
    c.fillRect(0, 0, w, h * 0.2);
    print(c, 'PC BUILDER 3D', w * 0.05, h * 0.1, h * 0.11);
    print(c, 'EXPRESS', w * 0.95, h * 0.1, h * 0.09, { align: 'right', color: '#ffd23f' });
    c.fillStyle = '#9a9a96';
    for (let i = 0; i < 4; i++) c.fillRect(w * 0.05, h * (0.28 + i * 0.07), w * (0.5 - i * 0.07), 7); // address lines
    c.strokeStyle = '#15161a';
    c.lineWidth = 4;
    c.strokeRect(w * 0.7, h * 0.27, w * 0.25, h * 0.26);
    print(c, '24h', w * 0.825, h * 0.4, h * 0.14, { color: '#15161a', align: 'center' });
    barcode(c, w * 0.06, h * 0.62, w * 0.6, h * 0.2, rand);
    print(c, code(rand, 'SK 0000 0000 0000 A'), w * 0.06, h * 0.91, h * 0.07, { color: '#15161a', font: '' });
  }), 0, rough);
  const tape = mat(0xcdb07a, { roughness: 0.25 });

  // body: bottom, four walls (print on the long ones), tape ends on the short ones
  group.add(box(W, T, D, plain));
  for (const s of [-1, 1]) {
    group.add(box(W, H - T, T, faceMats(plain, { [s > 0 ? 4 : 5]: printed }), 0, T, s * (D / 2 - T / 2)));
    group.add(box(T, H - 2 * T, D - 2 * T, plain, s * (W / 2 - T / 2), T, 0));
    group.add(box(0.004, 0.45, 0.3, tape, s * (W / 2 + 0.002), H - 0.45, 0));
  }

  // flaps: pivot Group on the hinge, the panel reaches from it toward the box centre
  const outer = [1, -1].map(s => { // long flaps on the ±z edges, turn around x
    const pivot = new THREE.Group();
    pivot.position.set(0, H, s * (D / 2));
    pivot.add(box(W, T, D / 2, plain, 0, 0, -s * (D / 4)), box(W, 0.004, 0.15, tape, 0, T, -s * (D / 2 - 0.075)));
    if (s > 0) pivot.add(box(1.0, 0.004, 0.7, faceMats(mat(0xf4f4f1, rough), { 2: label }), 0.8, T, -0.55));
    group.add(pivot);
    return pivot;
  });
  const inner = [1, -1].map(s => { // short flaps on the ±x edges, one board lower, turn around z
    const pivot = new THREE.Group();
    pivot.position.set(s * (W / 2 - T), H - T, 0);
    pivot.add(box(D / 2, T, D - 0.08, plain, -s * (D / 4), 0, 0));
    group.add(pivot);
    return pivot;
  });

  // in: k – 0 closed .. 1 open
  function setOpen(k) {
    const { smoothstep } = THREE.MathUtils;
    outer.forEach((pivot, i) => (pivot.rotation.x = (i ? -1 : 1) * 2.5 * smoothstep(k, 0, 0.65)));
    inner.forEach((pivot, i) => (pivot.rotation.z = (i ? 1 : -1) * 2.0 * smoothstep(k, 0.35, 1)));
  }
  setOpen(0);
  return { group, setOpen };
}

// ============================================================
// Tools from OBJ + MTL files (public/models/tools/)
// An .obj file holds the geometry (v = vertex, vn = normal, f = face) and
// names a material with "usemtl"; the .mtl file next to it defines those
// materials (Kd = diffuse colour, Ks = specular colour, Ns = shininess).
// ============================================================
// Loads one tool: first the materials, then the geometry that uses them.
// in:  name – file name without extension
// out: Promise<Group> with shadow-casting meshes
async function loadTool(name) {
  const dir = `${import.meta.env.BASE_URL}models/tools/`;
  // 1. MTLLoader parses the .mtl into a MaterialCreator; preload() builds its materials
  const materials = await new MTLLoader().setPath(dir).loadAsync(`${name}.mtl`);
  materials.preload();
  // 2. OBJLoader parses the .obj and gives every "usemtl" group the matching material
  const model = await new OBJLoader().setMaterials(materials).setPath(dir).loadAsync(`${name}.obj`);
  if (!model.children.length) throw new Error(`${name}.obj holds no geometry`);
  // 3. MTL materials are Phong; the scene is lit with PBR materials, so each one is
  //    translated once (meshes share them): Kd -> colour, Ns (shininess) -> roughness,
  //    Ks (specular) -> metalness
  const standard = new Map(); // Phong material -> its Standard twin
  const toStandard = phong => {
    if (!standard.has(phong)) {
      standard.set(phong, mat(phong.color, { roughness: 1 - Math.min(phong.shininess, 220) / 250, metalness: phong.specular.r * 0.6 }));
    }
    return standard.get(phong);
  };
  // 4. every mesh of the model casts and receives shadows
  model.traverse(o => {
    if (!o.isMesh) return;
    o.material = Array.isArray(o.material) ? o.material.map(toStandard) : toStandard(o.material);
    o.castShadow = true;
    o.receiveShadow = true;
  });
  standard.forEach((_, phong) => phong.dispose());
  return model;
}

// Stand-ins built from primitives, used when a tool file cannot be loaded
const TOOL_FALLBACK = {
  screwdriver() {
    const g = new THREE.Group();
    g.add(cyl(0.03, 0.008, 0.1, mat(0x1a1b1e), 0, 0, 0, 8), cyl(0.03, 0.03, 0.56, mat(0xc7ccd3, { metalness: 0.9, roughness: 0.2 }), 0, 0.1, 0, 8),
      cyl(0.1, 0.08, 0.54, mat(0xe65414, { roughness: 0.5 }), 0, 0.66, 0, 12));
    return g;
  },
  paste() {
    const g = new THREE.Group();
    g.add(cyl(0.022, 0.01, 0.12, mat(0x292b30), 0, 0, 0, 8), cyl(0.06, 0.06, 0.5, mat(0xe0e5eb, { roughness: 0.4 }), 0, 0.12, 0, 12),
      cyl(0.03, 0.03, 0.28, mat(0x1f1f24), 0, 0.62, 0, 8));
    return g;
  },
};

// Loads the screwdriver and the thermal-paste syringe.
// out: Promise<{ screwdriver, pasteTube }> – Groups with the origin at the tip,
//      tip pointing -y, 1.2 and 0.9 long; a missing file gives the stand-in
export async function loadTools() {
  const [screwdriver, pasteTube] = await Promise.all(['screwdriver', 'paste'].map(name => loadTool(name).catch(() => TOOL_FALLBACK[name]())));
  return { screwdriver, pasteTube };
}
