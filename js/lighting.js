/*
 * PC Builder 3D – lighting.js
 * Lights and materials (lesson L08): ambient light, a desk lamp
 * (SpotLight with shadows), RGB point lights and a rotating RGB
 * beacon that run while the PC is on, light helpers, shadow map
 * types and a switch between the Basic, Lambert, Phong and
 * Standard (PBR) material models.
 * Author:  Andrii Kolomiiets
 * Version: 2.0, 2026-12-01
 */

// in:  ctx – shared context from main.js (THREE, scene, gui, hemi, sun, board, on, isPowered)
export function initLighting(ctx) {
  const { THREE, scene, renderer, gui, hemi, sun } = ctx;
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
  const ambient = new THREE.AmbientLight(0xffffff, 0.15);
  scene.add(ambient);

  // ============================================================
  // Desk lamp: warm SpotLight with shadows aimed at the board
  // ============================================================
  const LAMP_HEAD = new THREE.Vector3(2.2, 3.3, -1.9);
  const lampTarget = new THREE.Object3D();
  lampTarget.position.set(0, ctx.BOARD_Y, 0);
  scene.add(lampTarget);

  const lamp = new THREE.SpotLight(0xffd9a0, 60, 9, Math.PI / 7, 0.4, 2);
  lamp.position.copy(LAMP_HEAD);
  lamp.target = lampTarget;
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.camera.near = 0.5;
  lamp.shadow.camera.far = 9;
  lamp.shadow.bias = -0.0005;
  scene.add(lamp);
  const lampHelper = new THREE.SpotLightHelper(lamp);
  addHelper(lampHelper);

  const lampModel = makeLampModel();
  scene.add(lampModel.group);

  // Lamp stand, arm and shade; the bulb glows while the lamp is on
  // out: { group, bulb } – bulb is the MeshBasicMaterial of the bulb
  function makeLampModel() {
    const group = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0x2a2d33, metalness: 0.6, roughness: 0.4 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 0.08, 32), metal);
    base.position.set(2.7, 0.04, -2.4);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.5, 12), metal);
    pole.position.set(2.7, 1.8, -2.4);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 12), metal);
    arm.position.lerpVectors(new THREE.Vector3(2.7, 3.5, -2.4), LAMP_HEAD, 0.5);
    arm.lookAt(LAMP_HEAD);
    arm.rotateX(Math.PI / 2); // cylinder axis (y) along the arm
    for (const m of [base, pole, arm]) m.castShadow = m.receiveShadow = true;

    // head points its local +z at the board; the shade opens towards +z
    const head = new THREE.Group();
    head.position.copy(LAMP_HEAD);
    head.lookAt(lampTarget.position);
    const shade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.32, 0.4, 32, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x3d6b5a, metalness: 0.3, roughness: 0.5, side: THREE.DoubleSide }),
    );
    shade.rotation.x = -Math.PI / 2; // wide end (-y) turned to +z
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe2b0 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), bulbMat);
    bulb.position.z = 0.05;
    head.add(shade, bulb);
    group.add(base, pole, arm, head);
    return { group, bulb: bulbMat };
  }

  // Turns the lamp light on or off and dims the bulb with it
  // in:  on – boolean
  function setLamp(on) {
    lamp.visible = on;
    lampModel.bulb.color.setHex(on ? 0xffe2b0 : 0x55504a);
  }

  // ============================================================
  // RGB lighting inside the case, on while the PC is powered
  // ============================================================
  const RGB_SPOTS = [
    [0.0, 0.55, 1.2],  // in front of the graphics card fans
    [-0.2, 0.6, -0.6], // above the CPU cooler
    [-0.6, 0.6, 1.6],  // above the power supply fan
  ];
  const rgbLights = RGB_SPOTS.map(([x, y, z]) => {
    const light = new THREE.PointLight(0xff0000, 3, 2.5, 2);
    light.position.set(x, y, z);
    scene.add(light);
    addHelper(new THREE.PointLightHelper(light, 0.08));
    return light;
  });

  // Rotating beacon on top of the front wall: two opposite SpotLights
  // whose targets are children of a spinning group (like a police light)
  const beacon = new THREE.Group();
  beacon.position.set(1.5, 0.78, 2.4);
  scene.add(beacon);
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0x333333 });
  beacon.add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.12, 16), beaconMat));
  const beaconLights = [-1, 1].map(side => {
    const light = new THREE.SpotLight(0xff0000, 25, 5, Math.PI / 9, 0.4, 2);
    const target = new THREE.Object3D();
    target.position.set(side * 2.5, -0.8, 0);
    beacon.add(light, target);
    light.target = target;
    addHelper(new THREE.SpotLightHelper(light));
    return light;
  });

  const rgb = { mode: 'With power' };

  // Shows or hides the RGB lights and the beacon from power state and GUI mode
  function refreshRgb() {
    const on = rgb.mode === 'Always on' || (rgb.mode === 'With power' && ctx.isPowered());
    for (const light of [...rgbLights, ...beaconLights]) light.visible = on;
    if (!on) beaconMat.color.setHex(0x333333);
  }
  refreshRgb();
  ctx.on('power', refreshRgb);

  // Every frame: cycle the RGB hues, spin the beacon, refresh visible helpers
  // in:  dt – seconds since the last frame, time – seconds since start
  ctx.on('update', (dt, time) => {
    if (rgbLights[0].visible) {
      rgbLights.forEach((light, i) => light.color.setHSL((time * 0.15 + i / 3) % 1, 1, 0.5));
      beaconLights.forEach((light, i) => light.color.setHSL((time * 0.25 + i / 2) % 1, 1, 0.5));
      beaconMat.color.copy(beaconLights[0].color);
      beacon.rotation.y += Math.PI * 1.5 * dt;
    }
    if (helpers[0].visible) {
      scene.updateMatrixWorld();
      helpers.forEach(h => h.update());
    }
  });

  // ============================================================
  // Material models: Basic / Lambert / Phong / Standard (PBR).
  // Every mesh keeps its original MeshStandardMaterial in
  // userData.stdMaterial so switching back restores it. Meshes
  // that are not Standard (slot markers, screen, bulbs, helpers)
  // and LEDs whose emissive main.js animates are left alone.
  // ============================================================
  const MODELS = { Basic: THREE.MeshBasicMaterial, Lambert: THREE.MeshLambertMaterial, Phong: THREE.MeshPhongMaterial };
  const converted = new WeakMap(); // Standard material -> { Basic, Lambert, Phong }
  const look = { model: 'Standard', roughness: 0, metalness: 0 };

  // Returns the copy of a Standard material in another lighting model (cached)
  // in:  std – MeshStandardMaterial, model – 'Basic' | 'Lambert' | 'Phong'
  // out: material of that model with the same colour, texture and emissive
  function convert(std, model) {
    let cache = converted.get(std);
    if (!cache) converted.set(std, (cache = {}));
    if (!cache[model]) {
      const m = new MODELS[model]({ color: std.color, map: std.map, transparent: std.transparent, opacity: std.opacity, side: std.side });
      if (model !== 'Basic') m.emissive.copy(std.emissive);
      if (model === 'Phong') m.shininess = (1 - std.roughness) ** 2 * 100; // smoother = sharper highlight
      cache[model] = m;
    }
    return cache[model];
  }

  // Applies the chosen material model and the roughness/metalness offsets
  // to every eligible mesh in the scene (also parts installed later)
  function applyMaterials() {
    scene.traverse(o => {
      if (!o.isMesh || o.userData.led || o.material === ctx.board.userData.debugLed) return;
      const std = o.userData.stdMaterial ?? o.material;
      const list = [std].flat();
      if (!list.every(m => m.isMeshStandardMaterial)) return;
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
  ctx.on('buildChanged', applyMaterials);

  // ============================================================
  // Shadow map type: Basic (hard), PCF (filtered), VSM (soft)
  // ============================================================
  const SHADOW_TYPES = { Basic: THREE.BasicShadowMap, PCF: THREE.PCFShadowMap, VSM: THREE.VSMShadowMap };
  const shadows = { type: 'PCF' };

  // Switches renderer.shadowMap.type and recompiles all materials
  function applyShadowType() {
    renderer.shadowMap.type = SHADOW_TYPES[shadows.type];
    scene.traverse(o => {
      if (o.material) [o.material].flat().forEach(m => (m.needsUpdate = true));
    });
  }

  // ============================================================
  // GUI
  // ============================================================
  const lights = gui.addFolder('Lights');
  lights.add(ambient, 'intensity', 0, 2, 0.01).name('ambient');
  lights.add(hemi, 'intensity', 0, 3, 0.01).name('hemisphere');
  lights.add(sun, 'intensity', 0, 6, 0.01).name('sun');
  lights.add({ on: true }, 'on').name('desk lamp').onChange(setLamp);
  lights.add(lamp, 'intensity', 0, 150, 1).name('lamp intensity (cd)');
  lights.add(lamp, 'angle', 0.1, Math.PI / 3, 0.01).name('lamp angle').onChange(() => lampHelper.update());
  lights.add(lamp, 'penumbra', 0, 1, 0.01).name('lamp penumbra');
  lights.add(rgb, 'mode', ['With power', 'Always on', 'Off']).name('RGB + beacon').onChange(refreshRgb);
  lights.add({ on: false }, 'on').name('helpers').onChange(on => helpers.forEach(h => (h.visible = on)));
  lights.add(shadows, 'type', Object.keys(SHADOW_TYPES)).name('shadow map').onChange(applyShadowType);
  lights.close();

  const materials = gui.addFolder('Materials');
  materials.add(look, 'model', ['Basic', 'Lambert', 'Phong', 'Standard']).name('model').onChange(applyMaterials);
  materials.add(look, 'roughness', -1, 1, 0.01).name('roughness ± (Std)').onChange(applyMaterials);
  materials.add(look, 'metalness', -1, 1, 0.01).name('metalness ± (Std)').onChange(applyMaterials);
  materials.close();
}
