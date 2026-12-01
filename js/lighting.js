/*
 * PC Builder 3D – lighting.js
 * Lights and materials (lesson L08): ambient light, a ceiling
 * SpotLight with shadows aimed at the case, a warm PointLight in
 * the pendant lamp of the room, light helpers, shadow map types
 * and a switch between the Basic, Lambert, Phong and Standard
 * (PBR) material models. No coloured lights: the PC only glows
 * by its own LEDs.
 * Author:  Andrii Kolomiiets
 * Version: 3.1, 2026-12-01
 */
import { addMessages } from './i18n.js';
import { ROOM, guiLabel } from './environment.js';

addMessages({
  en: {
    'light.title': 'Lights',
    'light.ambient': 'Ambient',
    'light.hemi': 'Hemisphere',
    'light.sun': 'Sun',
    'light.spot': 'Ceiling spotlight',
    'light.spotIntensity': 'Spotlight intensity (cd)',
    'light.spotAngle': 'Spotlight angle',
    'light.spotPenumbra': 'Spotlight penumbra',
    'light.bulb': 'Room bulb intensity (cd)',
    'light.helpers': 'Light helpers',
    'light.shadowMap': 'Shadow map',
    'light.materials': 'Materials',
    'light.model': 'Material model',
    'light.roughness': 'Roughness ± (Standard)',
    'light.metalness': 'Metalness ± (Standard)',
  },
  sk: {
    'light.title': 'Svetlá',
    'light.ambient': 'Ambientné',
    'light.hemi': 'Hemisférické',
    'light.sun': 'Slnko',
    'light.spot': 'Stropný reflektor',
    'light.spotIntensity': 'Intenzita reflektora (cd)',
    'light.spotAngle': 'Uhol reflektora',
    'light.spotPenumbra': 'Polotieň reflektora',
    'light.bulb': 'Intenzita žiarovky (cd)',
    'light.helpers': 'Pomocné objekty svetiel',
    'light.shadowMap': 'Tieňová mapa',
    'light.materials': 'Materiály',
    'light.model': 'Model materiálu',
    'light.roughness': 'Drsnosť ± (Standard)',
    'light.metalness': 'Kovovosť ± (Standard)',
  },
});

const SPOT_POS = [1.5, ROOM.ceiling - 0.3, 3.2]; // ceiling spotlight, above the front of the desk
const SPOT_AIM = [0, 0, 0.8];                    // centre of the case tray
// pendant lamp in the middle of the room, on a short cord so the orbit camera passes under it
const BULB_POS = [(ROOM.minX + ROOM.maxX) / 2, ROOM.ceiling - 3.6, (ROOM.minZ + ROOM.maxZ) / 2];
const GLOW_ON = 0xfff0d2;                        // lamp glass, lit
const GLOW_OFF = 0x5a554d;                       // lamp glass, dark
const SHADE_GLOW = 0.45;                         // emissive share of the lamp shade while the bulb is on

// in:  ctx – shared context from main.js (THREE, scene, renderer, gui, hemi, sun, on)
export function initLighting(ctx) {
  const { THREE, scene, renderer, gui, hemi, sun } = ctx;
  const fixtures = scene.getObjectByName('room') ?? scene; // lamp bodies disappear with the room
  const helpers = [];

  // Adds a light helper to the scene, hidden until "helpers" is ticked
  // in:  helper – PointLightHelper or SpotLightHelper
  function addHelper(helper) {
    helper.visible = false;
    scene.add(helper);
    helpers.push(helper);
  }

  // ============================================================
  // Ambient light: lifts every surface evenly, no direction
  // ============================================================
  const ambient = new THREE.AmbientLight(0xfff4e6, 0.5);
  scene.add(ambient);

  // ============================================================
  // Ceiling spotlight: SpotLight with shadows aimed at the case,
  // in a flush downlight (ring + glowing glass)
  // ============================================================
  const spotTarget = new THREE.Object3D();
  spotTarget.position.set(...SPOT_AIM);
  scene.add(spotTarget);

  const spot = new THREE.SpotLight(0xffe6c4, 760, 0, 0.36, 0.5, 2);
  spot.position.set(...SPOT_POS);
  spot.target = spotTarget;
  spot.castShadow = true;
  spot.shadow.mapSize.set(2048, 2048);
  spot.shadow.camera.near = 6;
  spot.shadow.camera.far = ROOM.ceiling - ROOM.floor + 4;
  spot.shadow.bias = -0.0004;
  scene.add(spot);
  const spotHelper = new THREE.SpotLightHelper(spot);
  addHelper(spotHelper);

  const metal = new THREE.MeshStandardMaterial({ color: 0xd8d4cc, metalness: 0.5, roughness: 0.45 });
  const spotGlass = new THREE.MeshBasicMaterial({ color: GLOW_ON });
  const downlight = new THREE.Group();
  downlight.position.set(SPOT_POS[0], ROOM.ceiling, SPOT_POS[2]);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.24, 32), metal);
  ring.position.y = -0.12;
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.7, 32), spotGlass);
  glass.rotation.x = Math.PI / 2; // faces down
  glass.position.y = -0.245;
  downlight.add(ring, glass);
  fixtures.add(downlight);

  // ============================================================
  // Room bulb: warm PointLight in a pendant lamp (ceiling rose,
  // cord, socket, bulb and a cone shade open at the bottom)
  // ============================================================
  const bulb = new THREE.PointLight(0xffd9a8, 360, 0, 2);
  bulb.position.set(...BULB_POS);
  scene.add(bulb);
  addHelper(new THREE.PointLightHelper(bulb, 0.8));

  const bulbGlass = new THREE.MeshBasicMaterial({ color: GLOW_ON });
  const pendant = new THREE.Group();
  pendant.position.set(...BULB_POS);
  const drop = ROOM.ceiling - BULB_POS[1]; // from the ceiling down to the bulb
  const cordLength = drop - 0.6;
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, cordLength, 8), new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.8 }));
  cord.position.y = 0.6 + cordLength / 2;
  const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.2, 24), metal);
  rose.position.y = drop - 0.1;
  const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.35, 16), metal);
  socket.position.y = 0.42;
  const shadeMaterial = new THREE.MeshStandardMaterial({ color: 0xe9dfc8, emissive: 0xffe2b0, emissiveIntensity: SHADE_GLOW, roughness: 0.9, side: THREE.DoubleSide });
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.9, 1.5, 32, 1, true), shadeMaterial);
  shade.position.y = 0.15;
  pendant.add(cord, rose, socket, shade, new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 16), bulbGlass));
  fixtures.add(pendant);

  // Lit or dark look of the pendant lamp. in: on – bool
  function setBulbGlow(on) {
    bulbGlass.color.setHex(on ? GLOW_ON : GLOW_OFF);
    shadeMaterial.emissiveIntensity = on ? SHADE_GLOW : 0;
  }

  // Every frame: refresh the helpers while they are shown
  ctx.on('update', () => helpers[0].visible && helpers.forEach(h => h.update()));

  // ============================================================
  // Material models: Basic / Lambert / Phong / Standard (PBR).
  // Every mesh keeps its original MeshStandardMaterial in
  // userData.stdMaterial so switching back restores it. Meshes
  // that are not Standard (slot markers, screen, lamp glass,
  // helpers) and LEDs whose emissive is animated are left alone.
  // ============================================================
  const MODELS = { Basic: THREE.MeshBasicMaterial, Lambert: THREE.MeshLambertMaterial, Phong: THREE.MeshPhongMaterial };
  const converted = new WeakMap(); // Standard material -> { Basic, Lambert, Phong }
  const look = { model: 'Standard', roughness: 0, metalness: 0 };

  // Returns the copy of a Standard material in another lighting model. The
  // copy is cached, brought up to date with the original on every call (its
  // texture may have loaded since) and disposed together with it.
  // in:  std – MeshStandardMaterial, model – 'Basic' | 'Lambert' | 'Phong'
  // out: material of that model with the same colour, texture and emissive
  function convert(std, model) {
    let cache = converted.get(std);
    if (!cache) {
      converted.set(std, (cache = {}));
      std.addEventListener('dispose', () => Object.values(cache).forEach(m => m.dispose()));
    }
    const m = (cache[model] ??= new MODELS[model]({ side: std.side }));
    m.needsUpdate = m.map !== std.map || m.transparent !== std.transparent; // these two change the shader
    m.color.copy(std.color);
    Object.assign(m, { map: std.map, transparent: std.transparent, opacity: std.opacity });
    if (model !== 'Basic') {
      m.emissive.copy(std.emissive);
      m.emissiveIntensity = std.emissiveIntensity;
    }
    if (model === 'Phong') m.shininess = (1 - std.roughness) ** 2 * 100; // smoother = sharper highlight
    return m;
  }

  // Applies the chosen material model and the roughness/metalness offsets to
  // every eligible mesh in the scene. Parts appear at any time (delivery,
  // install), so this runs again on every change of the build.
  function applyMaterials() {
    const animated = new Set(); // emissive materials driven by other modules
    scene.traverse(o => {
      if (o.userData.debugLed) animated.add(o.userData.debugLed); // part roots come before their meshes
      if (!o.isMesh || o.userData.led) return;
      const std = o.userData.stdMaterial ?? o.material;
      const list = [std].flat();
      if (!list.every(m => m.isMeshStandardMaterial && !m.userData.led && !animated.has(m))) return;
      o.userData.stdMaterial = std;
      for (const m of list) {
        m.userData.base ??= { roughness: m.roughness, metalness: m.metalness };
        m.roughness = THREE.MathUtils.clamp(m.userData.base.roughness + look.roughness, 0, 1);
        m.metalness = THREE.MathUtils.clamp(m.userData.base.metalness + look.metalness, 0, 1);
      }
      if (look.model === 'Standard') o.material = std;
      else o.material = Array.isArray(std) ? std.map(m => convert(m, look.model)) : convert(std, look.model);
    });
  }
  for (const event of ['ordered', 'installed', 'buildChanged']) ctx.on(event, applyMaterials);

  // A part that leaves the scene gets its own materials back, so whoever
  // disposes it reaches the originals (and through them the copies)
  // in:  slot – the slot being emptied
  ctx.on('removed', slot => slot.mesh?.traverse(o => {
    if (!o.userData.stdMaterial) return;
    o.material = o.userData.stdMaterial;
    delete o.userData.stdMaterial;
  }));

  // ============================================================
  // Shadow map type: Basic (hard), PCF (filtered), VSM (soft)
  // ============================================================
  const SHADOW_TYPES = { Basic: THREE.BasicShadowMap, PCF: THREE.PCFShadowMap, VSM: THREE.VSMShadowMap };
  const shadows = { type: Object.keys(SHADOW_TYPES).find(k => SHADOW_TYPES[k] === renderer.shadowMap.type) ?? 'PCF' };

  // Switches renderer.shadowMap.type and recompiles all materials
  function applyShadowType() {
    renderer.shadowMap.type = SHADOW_TYPES[shadows.type];
    scene.traverse(o => {
      if (o.material) [o.material].flat().forEach(m => (m.needsUpdate = true));
    });
  }

  // ============================================================
  // GUI folders "Lights" and "Materials"
  // ============================================================
  const lights = guiLabel(gui.addFolder(''), 'light.title');
  guiLabel(lights.add(ambient, 'intensity', 0, 2, 0.01), 'light.ambient');
  guiLabel(lights.add(hemi, 'intensity', 0, 3, 0.01), 'light.hemi');
  guiLabel(lights.add(sun, 'intensity', 0, 6, 0.01), 'light.sun');
  guiLabel(lights.add(spot, 'visible'), 'light.spot').onChange(on => spotGlass.color.setHex(on ? GLOW_ON : GLOW_OFF));
  guiLabel(lights.add(spot, 'intensity', 0, 3000, 10), 'light.spotIntensity');
  guiLabel(lights.add(spot, 'angle', 0.1, 0.9, 0.01), 'light.spotAngle');
  guiLabel(lights.add(spot, 'penumbra', 0, 1, 0.01), 'light.spotPenumbra');
  guiLabel(lights.add(bulb, 'intensity', 0, 2000, 10), 'light.bulb').onChange(v => setBulbGlow(v > 0));
  guiLabel(lights.add({ on: false }, 'on'), 'light.helpers').onChange(on => helpers.forEach(h => (h.visible = on)));
  guiLabel(lights.add(shadows, 'type', Object.keys(SHADOW_TYPES)), 'light.shadowMap').onChange(applyShadowType);
  lights.close();

  const materials = guiLabel(gui.addFolder(''), 'light.materials');
  guiLabel(materials.add(look, 'model', ['Basic', 'Lambert', 'Phong', 'Standard']), 'light.model').onChange(applyMaterials);
  guiLabel(materials.add(look, 'roughness', -1, 1, 0.01), 'light.roughness').onChange(applyMaterials);
  guiLabel(materials.add(look, 'metalness', -1, 1, 0.01), 'light.metalness').onChange(applyMaterials);
  materials.close();
}
