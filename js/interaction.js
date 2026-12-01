/*
 * PC Builder 3D – interaction.js
 * Hover feedback on parts (glow + slight growth; the part under the pointer
 * comes from main.js's raycaster through the 'hover' event, L07) and the
 * flight of a part along a CatmullRomCurve3 path (L09/10), used for
 * installing, unpacking and putting parts back on the side table.
 * Author:  Andrii Kolomiiets
 * Version: 3.1, 2026-12-01
 */
import { addMessages } from './i18n.js';
import { guiLabel } from './environment.js';

addMessages({
  en: {
    'core.gui.interaction': 'Interaction',
    'core.gui.hover': 'Hover effect',
    'core.gui.hoverScale': 'Hover scale',
    'core.gui.flyDuration': 'Flight duration (s)',
    'core.gui.showPath': 'Show flight path',
  },
  sk: {
    'core.gui.interaction': 'Interakcia',
    'core.gui.hover': 'Zvýraznenie pod kurzorom',
    'core.gui.hoverScale': 'Zväčšenie pod kurzorom',
    'core.gui.flyDuration': 'Trvanie letu (s)',
    'core.gui.showPath': 'Zobraziť dráhu letu',
  },
});

// in:  ctx – shared context from main.js; replaces ctx.animateInstall
export function initInteraction(ctx) {
  const { THREE, scene, camera, gui } = ctx;

  const settings = { hover: true, hoverScale: 1.05, flyDuration: 0.6, showPath: false };
  const GLOW = new THREE.Color(0x38bdf8); // colour the hovered part glows towards
  const GLOW_EMISSIVE = 0.08;             // emissive blend at full hover (adds light, keep low)
  const GLOW_TINT = 0.3;                  // colour blend at full hover (MeshBasicMaterial)
  const UP = new THREE.Vector3(0, 1, 0);

  // ============================================================
  // Hover: glow and grow the part under the pointer
  // ============================================================
  const fading = new Map(); // part root -> { t, mats: Set of touched materials }
  let hovered = null;       // part root under the pointer

  // Sets the hovered part; the previous one fades back in 'update'
  // in:  root – part root or null
  function setHovered(root) {
    hovered = root;
    if (root && !fading.has(root)) fading.set(root, { t: 0, mats: new Set() });
  }

  // Blends a material towards the glow colour, saving the original first.
  // Emissive materials glow; MeshBasicMaterial gets its colour tinted.
  // in:  m – material, k – hover progress 0..1
  function glow(m, k) {
    const [key, saved, amount] = m.emissive ? ['emissive', 'originalEmissive', GLOW_EMISSIVE] : ['color', 'originalColor', GLOW_TINT];
    if (!m[key]) return;
    m.userData[saved] ??= m[key].clone();
    m[key].copy(m.userData[saved]).lerp(GLOW, amount * k);
  }

  // Puts back the colour saved by glow()
  // in:  m – material
  function restore(m) {
    if (m.userData.originalEmissive) m.emissive.copy(m.userData.originalEmissive);
    if (m.userData.originalColor) m.color.copy(m.userData.originalColor);
    delete m.userData.originalEmissive;
    delete m.userData.originalColor;
  }

  // Steps the hover fade of every touched part. Only the part root is
  // scaled, so whatever hangs on it (screws, marker rings) grows with it.
  // A part glows only while nothing is in the hand (mode 'idle'): with a
  // tool, a cable or another part held it could not be picked up anyway.
  // Materials are looked up each frame, so a global material swap mid-hover
  // still gets the glow. LED strips and the board's debug LED are skipped:
  // main.js drives them.
  // in:  dt – frame time in seconds
  function updateHover(dt) {
    for (const [root, state] of fading) {
      state.t = THREE.MathUtils.damp(state.t, root === hovered && ctx.mode === 'idle' ? 1 : 0, 12, dt);
      if (root !== hovered && state.t < 0.005) {
        state.mats.forEach(restore);
        root.scale.setScalar(1);
        fading.delete(root);
        continue;
      }
      root.scale.setScalar(1 + (settings.hoverScale - 1) * state.t);
      root.traverse(o => {
        if (!o.isMesh || o.userData.led) return;
        for (const m of [o.material].flat()) {
          if (m === root.userData.debugLed) continue;
          state.mats.add(m);
          glow(m, state.t);
        }
      });
    }
  }

  // Drops every hover effect at once (settings switch, reset)
  function clearHover() {
    hovered = null;
    for (const [root, state] of fading) {
      state.mats.forEach(restore);
      root.scale.setScalar(1);
    }
    fading.clear();
  }

  // 'hover'(object | null): the clickable object under the pointer; only parts react
  ctx.on('hover', object => setHovered(settings.hover && object?.userData.part ? object : null));

  // ============================================================
  // Flight along a CatmullRomCurve3
  // ============================================================
  const flights = []; // { mesh, to, curve, from, turnTo, t, line, done }

  // Path from the current position up and out towards the viewer,
  // then straight down onto the target
  // in:  from, to – Vector3 world positions
  // out: CatmullRomCurve3
  function flightCurve(from, to) {
    const toward = camera.position.clone().sub(to).setY(0).normalize().multiplyScalar(0.6);
    const peak = from.clone().lerp(to, 0.5).add(toward).setY(Math.max(from.y, to.y) + 0.9);
    return new THREE.CatmullRomCurve3([from.clone(), peak, to.clone().setY(to.y + 0.35), to.clone()]);
  }

  // Thin line along the path, fades out during the flight
  // in:  curve – CatmullRomCurve3
  // out: THREE.Line added to the scene
  function pathLine(curve) {
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(curve.getPoints(48)),
      new THREE.LineBasicMaterial({ color: GLOW, transparent: true, opacity: 0.9 }),
    );
    scene.add(line);
    return line;
  }

  // Takes a flight off the list and frees its path line
  // in:  i – index in flights
  function dropFlight(i) {
    const { line } = flights.splice(i, 1)[0];
    if (!line) return;
    scene.remove(line);
    line.geometry.dispose();
    line.material.dispose();
  }

  // Flies a part along a curve to a target position.
  // in:  mesh – part root, to – Vector3 world target, done – called once the part has landed,
  //      turnTo – optional Quaternion the part turns to on the way (default: keeps its rotation)
  ctx.animateInstall = (mesh, to, done, turnTo) => {
    const old = flights.findIndex(f => f.mesh === mesh);
    if (old !== -1) dropFlight(old); // superseded by the new flight
    const curve = flightCurve(mesh.position, to);
    const from = mesh.quaternion.clone();
    flights.push({
      mesh, to: to.clone(), curve, from, turnTo: turnTo?.clone() ?? from, t: 0, done,
      line: settings.showPath ? pathLine(curve) : null,
    });
  };

  const tangent = new THREE.Vector3();
  const lean = new THREE.Quaternion();
  const base = new THREE.Quaternion();

  // Moves every flying part along its curve (ease-out cubic), leaning it in
  // the direction of travel from the curve tangent. A landed part gets its
  // exact target position and rotation, then its done() runs.
  // in:  dt – frame time in seconds
  function updateFlights(dt) {
    for (let i = flights.length - 1; i >= 0; i--) {
      const f = flights[i];
      if (!f.mesh.parent) { // the part left the scene mid-flight
        dropFlight(i);
        continue;
      }
      f.t = Math.min(1, f.t + dt / settings.flyDuration);
      if (f.t === 1) {
        f.mesh.position.copy(f.to);
        f.mesh.quaternion.copy(f.turnTo);
        dropFlight(i);
        f.done?.();
        continue;
      }
      const u = 1 - (1 - f.t) ** 3;
      f.mesh.position.copy(f.curve.getPointAt(u));
      f.curve.getTangentAt(u, tangent);
      tangent.set(tangent.x * 0.4, 1, tangent.z * 0.4).normalize(); // upright, tilted by horizontal motion
      base.slerpQuaternions(f.from, f.turnTo, u);
      f.mesh.quaternion.copy(lean.setFromUnitVectors(UP, tangent)).multiply(base);
      if (f.line) f.line.material.opacity = 0.9 * (1 - f.t);
    }
  }

  ctx.on('update', dt => {
    updateFlights(dt);
    updateHover(dt);
  });
  ctx.on('reset', () => {
    clearHover();
    while (flights.length) dropFlight(0);
  });

  // ============================================================
  // GUI
  // ============================================================
  const folder = guiLabel(gui.addFolder(''), 'core.gui.interaction');
  guiLabel(folder.add(settings, 'hover'), 'core.gui.hover').onChange(on => on || clearHover());
  guiLabel(folder.add(settings, 'hoverScale', 1, 1.2, 0.01), 'core.gui.hoverScale');
  guiLabel(folder.add(settings, 'flyDuration', 0.2, 2, 0.05), 'core.gui.flyDuration');
  guiLabel(folder.add(settings, 'showPath'), 'core.gui.showPath');
  folder.close();
}
