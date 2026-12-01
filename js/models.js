/*
 * PC Builder 3D – models.js
 * Procedural 3D models built from Three.js primitives: desk, case,
 * motherboard, monitor, cables and every part type.
 * Each part model has its origin at the bottom centre of the place
 * where it plugs in, so it can be dropped straight onto a slot.
 * Author:  Andrii Kolomiiets
 * Version: 2.0, 2026-12-01
 */
import * as THREE from 'three';

// ============================================================
// Helpers
// ============================================================
function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.1, ...opts });
}

// Box whose bottom face sits at y (not its centre)
function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y + h / 2, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Text drawn on a canvas, used as a texture for stickers and labels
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

// Box with a text label on one face.
// BoxGeometry face order: 0 +x, 1 -x, 2 +y, 3 -y, 4 +z, 5 -z
function labelledBox(w, h, d, color, face, text, labelOpts, x = 0, y = 0, z = 0) {
  const materials = Array(6).fill(mat(color));
  materials[face] = mat(0xffffff, { map: labelTexture(text, labelOpts) });
  return box(w, h, d, materials, x, y, z);
}

// Fan rotor spinning around its local y axis (see userData.spin)
export function makeFan(radius, color = 0x2b2d31) {
  const fan = new THREE.Group();
  fan.add(new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.32, radius * 0.32, 0.035, 24), mat(0x111214)));
  const bladeMat = mat(color, { roughness: 0.5 });
  const count = 7;
  for (let i = 0; i < count; i++) {
    const arm = new THREE.Group();
    arm.rotation.y = (i / count) * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.68, 0.008, radius * 0.3), bladeMat);
    blade.position.x = radius * 0.62;
    blade.rotation.x = 0.45;
    arm.add(blade);
    fan.add(arm);
  }
  fan.userData.spin = true;
  return fan;
}

// ============================================================
// Environment: desk, case, motherboard, monitor, cables
// ============================================================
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

// Tower case lying on its side: steel walls, a glass rim on top of them and
// a glass side panel on a hinge (parent-child: hinge Group → panel Group →
// glass + frame + handle).
// out: Group "case"; walls share material "caseShell" (carbon texture in
//      environment.js); hinge Group "casePanelHinge" turns around z to open
export function makeCase() {
  const g = new THREE.Group();
  g.name = 'case';
  const steel = mat(0x2c3036, { metalness: 0.5, roughness: 0.55 });
  const shell = mat(0x2c3036, { metalness: 0.4, roughness: 0.5 });
  shell.name = 'caseShell';
  const H = 0.7;
  g.add(box(3.0, 0.04, 5.0, steel, 0, 0, 0.8));    // motherboard tray
  g.add(box(0.04, H, 5.0, shell, -1.5, 0, 0.8));   // rear wall (I/O side)
  g.add(box(0.04, H, 5.0, shell, 1.5, 0, 0.8));    // front wall
  g.add(box(3.0, H, 0.04, shell, 0, 0, -1.7));     // top wall
  g.add(box(3.0, H, 0.04, shell, 0, 0, 3.3));      // bottom wall (PSU end)

  // glass rim above the steel walls, tall enough for the GPU and its cable
  const TOP = 1.8;
  const glassMat = mat(0x9fc3d8, { transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0, depthWrite: false });
  const glassBox = (w, h, d, x, y, z) => {
    const m = box(w, h, d, glassMat, x, y, z);
    m.castShadow = false;
    return m;
  };
  g.add(glassBox(0.015, TOP - H, 5.0, -1.5, H, 0.8), glassBox(0.015, TOP - H, 5.0, 1.5, H, 0.8),
    glassBox(3.0, TOP - H, 0.015, 0, H, -1.7), glassBox(3.0, TOP - H, 0.015, 0, H, 3.3));

  // hinge on the top edge of the rear side; the panel extends along +x from it
  const hinge = new THREE.Group();
  hinge.name = 'casePanelHinge';
  hinge.position.set(-1.5, TOP, 0.8);
  const panel = new THREE.Group();
  panel.position.x = 1.5;
  const glass = glassBox(2.96, 0.015, 4.96);
  const frame = mat(0x15171a, { metalness: 0.6, roughness: 0.35 });
  panel.add(glass,
    box(3.0, 0.03, 0.06, frame, 0, 0, -2.47), box(3.0, 0.03, 0.06, frame, 0, 0, 2.47),
    box(0.06, 0.03, 5.0, frame, -1.47, 0, 0), box(0.06, 0.03, 5.0, frame, 1.47, 0, 0),
    box(0.05, 0.06, 0.6, mat(0xb9bec4, { metalness: 0.8, roughness: 0.3 }), 1.42, 0.03, 0.8)); // handle
  hinge.add(panel);
  g.add(hinge);
  return g;
}

// Motherboard, 2.44 × 3.05 units (ATX 244 × 305 mm, 1 unit = 1 dm)
export function makeBoard() {
  const g = new THREE.Group();
  const T = 0.04; // top of the PCB
  const black = mat(0x1c1c1c);
  const heatsink = mat(0x3c4148, { metalness: 0.6, roughness: 0.4 });

  g.add(box(2.44, T, 3.05, mat(0x1f3a2c, { roughness: 0.8 })));
  g.add(box(0.5, 0.02, 0.5, mat(0xc9ccd1, { metalness: 0.6, roughness: 0.4 }), -0.2, T, -0.6)); // CPU socket
  [0.5, 0.62, 0.74, 0.86].forEach((x, i) => g.add(box(0.06, 0.08, 1.35, i % 2 ? mat(0x9aa0a6) : black, x, T, -0.6))); // RAM A1 A2 B1 B2
  g.add(box(0.9, 0.08, 0.07, black, -0.55, T, 0.55));               // PCIe x16
  g.add(box(0.3, 0.08, 0.07, black, -0.85, T, 1.05));               // PCIe x1
  g.add(box(0.8, 0.01, 0.22, mat(0x2a2f2c), -0.35, T, 0.15));       // M.2 pad
  g.add(box(0.12, 0.12, 0.5, mat(0xe8e8e8), 1.12, T, -0.05));       // 24-pin ATX power
  g.add(box(0.3, 0.1, 0.12, mat(0xe8e8e8), -0.9, T, -1.4));         // 8-pin CPU power
  g.add(box(1.0, 0.18, 0.25, heatsink, -0.4, T, -1.15));            // VRM heatsinks
  g.add(box(0.25, 0.18, 0.9, heatsink, -0.85, T, -0.45));
  g.add(box(0.25, 0.35, 0.9, mat(0x8a8f96, { metalness: 0.7, roughness: 0.35 }), -1.1, T, -0.7)); // rear I/O
  g.add(labelledBox(0.45, 0.08, 0.45, 0x3c4148, 2, 'B550', { bg: '#3c4148', fg: '#c9ccd1', width: 128, height: 128, font: 'bold 34px sans-serif' }, 0.4, T, 0.9)); // chipset

  const debugLed = mat(0x330000, { emissive: 0x000000 });
  g.add(box(0.06, 0.03, 0.04, debugLed, 0.95, T, -1.3));
  g.userData.debugLed = debugLed;
  g.userData.ports = {
    main: new THREE.Vector3(1.12, T + 0.12, -0.05),
    cpu: new THREE.Vector3(-0.9, T + 0.1, -1.4),
  };
  return g;
}

// Monitor with a canvas screen; draw(lines, opts) repaints it
export function makeMonitor() {
  const g = new THREE.Group();
  const plastic = mat(0x1a1b1e, { roughness: 0.4 });
  g.add(box(1.2, 0.05, 0.7, plastic));
  g.add(box(0.16, 1.1, 0.1, plastic, 0, 0.05, -0.1));
  g.add(box(3.6, 2.1, 0.12, plastic, 0, 1.0, 0));

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 576;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.9125), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  screen.position.set(0, 2.05, 0.061);
  g.add(screen);

  function draw(lines, { fg = '#d7dde5', bg = '#000000', center = false } = {}) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = fg;
    ctx.font = '30px Consolas, "Courier New", monospace';
    ctx.textBaseline = 'top';
    ctx.textAlign = center ? 'center' : 'left';
    lines.forEach((line, i) => ctx.fillText(line, center ? 512 : 56, (center ? 266 : 56) + i * 46));
    texture.needsUpdate = true;
  }
  draw(['No signal'], { fg: '#5c6370', center: true });
  return { group: g, draw };
}

// Power cable along a smooth curve through the given points
export function makeCable(points, color = 0xd9d9d9) {
  const curve = new THREE.CatmullRomCurve3(points);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.035, 8, false), mat(color, { roughness: 0.75 }));
  mesh.castShadow = true;
  return mesh;
}

// ============================================================
// Parts
// ============================================================
function makeCPU(part) {
  const g = new THREE.Group();
  g.add(box(0.42, 0.02, 0.42, mat(0x2f6b3a)));
  g.add(labelledBox(0.36, 0.03, 0.36, 0xb8bcc2, 2, part.short, { bg: '#b8bcc2', fg: '#30343a', width: 128, height: 128, font: 'bold 22px sans-serif' }, 0, 0.02, 0));
  return g;
}

function makeCooler() {
  const g = new THREE.Group();
  const alu = mat(0xb9bec4, { metalness: 0.7, roughness: 0.35 });
  g.add(box(0.44, 0.04, 0.44, mat(0x8c6a3f, { metalness: 0.8, roughness: 0.3 }))); // copper base
  for (let i = 0; i < 9; i++) g.add(box(0.5, 0.12, 0.012, alu, 0, 0.04, -0.24 + i * 0.06)); // fins
  const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.06, 32, 1, true), mat(0x1a1a1a, { side: THREE.DoubleSide }));
  shroud.position.y = 0.19;
  g.add(shroud);
  const fan = makeFan(0.25);
  fan.position.y = 0.19;
  g.add(fan);
  return g;
}

function makeRAM(part) {
  const g = new THREE.Group();
  const light = part.ram === 'DDR5';
  const color = light ? '#d9dce0' : '#1e1f22';
  g.add(labelledBox(0.04, 0.3, 1.33, color, 0, part.short, { bg: color, fg: light ? '#222' : '#e6e6e6', width: 448, height: 100 }));
  const led = box(0.045, 0.035, 1.28, mat(0x222222, { emissive: 0x000000 }), 0, 0.3, 0); // RGB strip
  led.userData.led = true;
  g.add(led);
  return g;
}

function makeSSD(part) {
  const g = new THREE.Group();
  g.add(box(0.8, 0.02, 0.22, mat(0x1d2b22)));
  g.add(labelledBox(0.56, 0.006, 0.18, 0x111111, 2, part.short, { bg: '#111', fg: '#e8e8e8', width: 320, height: 103 }, 0.03, 0.02, 0));
  return g;
}

// Origin = centre of the PCIe connector; the card stands up from the board
function makeGPU(part) {
  const g = new THREE.Group();
  const { len, thick, fans } = part;
  const start = -0.55; // card edge next to the bracket, relative to the connector
  const cx = start + len / 2;
  g.add(box(len, 1.0, 0.03, mat(0x1d2b22), cx, 0, 0)); // PCB
  g.add(labelledBox(len, 0.95, thick, 0x24272c, 2, part.short, { bg: '#24272c', fg: '#cfd3d8', width: 512, height: Math.round((512 * thick) / len) }, cx, 0.12, 0.02 + thick / 2)); // shroud
  const spacing = len / fans;
  for (let i = 0; i < fans; i++) {
    const holder = new THREE.Group();
    holder.rotation.x = Math.PI / 2; // fan axis points out of the shroud (+z)
    holder.position.set(start + spacing * (i + 0.5), 0.6, 0.02 + thick + 0.01);
    holder.add(makeFan(Math.min(0.42, spacing * 0.45)));
    g.add(holder);
  }
  g.add(box(0.04, 1.15, 0.36, mat(0x9aa0a6, { metalness: 0.7 }), start - 0.05, -0.05, 0.12)); // bracket
  g.userData.ports = { power: new THREE.Vector3(start + len - 0.45, 1.07, 0.02 + thick / 2) };
  return g;
}

// ATX power supply, 150 × 86 × 140 mm
function makePSU(part) {
  const g = new THREE.Group();
  g.add(labelledBox(1.5, 0.86, 1.4, '#1b1c1f', 0, part.short, { bg: '#1b1c1f', fg: '#f0f0f0', width: 300, height: 184 }));
  const grill = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.025, 8, 40), mat(0x55585e, { metalness: 0.6 }));
  grill.rotation.x = Math.PI / 2;
  grill.position.y = 0.87;
  g.add(grill);
  const fan = makeFan(0.46);
  fan.position.y = 0.875;
  g.add(fan);
  g.userData.ports = {
    main: new THREE.Vector3(0.4, 0.55, -0.71),
    cpu: new THREE.Vector3(-0.4, 0.55, -0.71),
    gpu: new THREE.Vector3(0, 0.3, -0.71),
  };
  return g;
}

export function makePart(part) {
  const builders = { cpu: makeCPU, cooler: makeCooler, ram: makeRAM, ssd: makeSSD, gpu: makeGPU, psu: makePSU };
  return builders[part.type](part);
}
