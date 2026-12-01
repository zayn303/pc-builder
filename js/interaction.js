/*
 * PC Builder 3D – interaction.js
 * Pointer hover on installed parts (Raycaster, L07) and the
 * fly-in of a part along a CatmullRomCurve3 path (L09/10).
 * Author:  Andrii Kolomiiets
 * Version: 2.0, 2026-12-01
 */

// in:  ctx – shared context from main.js
export function initInteraction(ctx) {
  const { THREE, scene, camera, renderer, slots, gui } = ctx;

  const settings = { hover: true, hoverScale: 1.08, flyDuration: 0.6, showPath: true };
  const GLOW = new THREE.Color(0x38bdf8); // colour the hovered part glows towards
  const GLOW_EMISSIVE = 0.08;             // emissive blend at full hover (adds light, keep low)
  const GLOW_TINT = 0.3;                  // colour blend at full hover (MeshBasicMaterial)
  const UP = new THREE.Vector3(0, 1, 0);

  // ============================================================
  // Hover: raycast from the pointer, glow and grow the part
  // ============================================================
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const fading = new Map(); // part root -> { t, mats: Set of touched materials }
  let hovered = null;       // part root under the pointer

  // Finds the installed part under the pointer
  // in:  event – PointerEvent on the canvas
  // out: part root (slot.mesh) or null
  function pick(event) {
    const rect = ctx.mainViewRect();
    const { clientX: x, clientY: y } = event;
    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) return null;
    pointer.set(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const roots = slots.filter(s => s.mesh).map(s => s.mesh);
    let obj = raycaster.intersectObjects(roots, true)[0]?.object;
    while (obj && !roots.includes(obj)) obj = obj.parent;
    return obj ?? null;
  }

  // Sets the hovered part; the previous one fades back in 'update'
  // in:  root – part root or null
  function setHovered(root) {
    hovered = root;
    if (root && !fading.has(root)) fading.set(root, { t: 0, mats: new Set() });
  }

  // Blends a material towards the glow colour, saving the original first.
  // Emissive materials glow; MeshBasicMaterial gets its colour tinted.
  // in:  m – material, t – hover progress 0..1
  function glow(m, t) {
    const [key, saved, k] = m.emissive ? ['emissive', 'originalEmissive', GLOW_EMISSIVE] : ['color', 'originalColor', GLOW_TINT];
    if (!m[key]) return;
    m.userData[saved] ??= m[key].clone();
    m[key].copy(m.userData[saved]).lerp(GLOW, k * t);
  }

  // Puts back the colour saved by glow()
  // in:  m – material
  function restore(m) {
    if (m.userData.originalEmissive) m.emissive.copy(m.userData.originalEmissive);
    if (m.userData.originalColor) m.color.copy(m.userData.originalColor);
    delete m.userData.originalEmissive;
    delete m.userData.originalColor;
  }

  // Steps the hover fade of every touched part. Materials are looked up
  // each frame, so a global material swap mid-hover still gets the glow.
  // in:  dt – frame time in seconds
  function updateHover(dt) {
    for (const [root, state] of fading) {
      state.t = THREE.MathUtils.damp(state.t, root === hovered ? 1 : 0, 12, dt);
      if (root !== hovered && state.t < 0.005) {
        state.mats.forEach(restore);
        root.scale.setScalar(1);
        fading.delete(root);
        continue;
      }
      root.scale.setScalar(1 + (settings.hoverScale - 1) * state.t);
      root.traverse(o => {
        if (!o.isMesh || o.userData.led) return; // RGB strips are driven by main.js
        for (const m of [o.material].flat()) {
          state.mats.add(m);
          glow(m, state.t);
        }
      });
    }
  }

  // Drops the hover at once, e.g. when the part was taken out
  function clearHover() {
    hovered = null;
    for (const [root, state] of fading) {
      state.mats.forEach(restore);
      root.scale.setScalar(1);
    }
    fading.clear();
  }

  const canvas = renderer.domElement;
  canvas.addEventListener('pointermove', e => setHovered(settings.hover && !e.buttons ? pick(e) : null));
  canvas.addEventListener('pointerleave', () => setHovered(null));
  ctx.on('buildChanged', clearHover);

  // ============================================================
  // Install fly-in along a CatmullRomCurve3
  // ============================================================
  const flights = []; // { mesh, to, curve, base, t, line }

  // Path from the current position up and out towards the viewer,
  // then straight down into the slot
  // in:  from, to – Vector3 world positions
  // out: CatmullRomCurve3
  function installCurve(from, to) {
    const toward = camera.position.clone().sub(to).setY(0).normalize().multiplyScalar(0.6);
    const peak = from.clone().lerp(to, 0.5).add(toward).setY(Math.max(from.y, to.y) + 0.9);
    return new THREE.CatmullRomCurve3([from.clone(), peak, to.clone().setY(to.y + 0.35), to.clone()]);
  }

  // Thin line along the path, fades out after the flight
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

  // Replaces main.js's straight tween: the part follows the curve
  // in:  mesh – part root, to – Vector3 slot position
  ctx.animateInstall = (mesh, to) => {
    const old = flights.findIndex(f => f.mesh === mesh);
    if (old !== -1) endFlight(old);
    const curve = installCurve(mesh.position, to);
    flights.push({ mesh, to: to.clone(), curve, base: mesh.quaternion.clone(), t: 0, line: settings.showPath ? pathLine(curve) : null });
  };

  // Snaps the part to the end of its path and frees the path line
  // in:  i – index in flights
  function endFlight(i) {
    const { mesh, to, base, line } = flights[i];
    mesh.position.copy(to);
    mesh.quaternion.copy(base); // exact original rotation, the part sits in its slot
    if (line) {
      scene.remove(line);
      line.geometry.dispose();
      line.material.dispose();
    }
    flights.splice(i, 1);
  }

  const tangent = new THREE.Vector3();
  const lean = new THREE.Quaternion();

  // Moves every flying part along its curve (ease-out cubic), leaning it
  // in the direction of travel from the curve tangent
  // in:  dt – frame time in seconds
  function updateFlights(dt) {
    for (let i = flights.length - 1; i >= 0; i--) {
      const f = flights[i];
      f.t = Math.min(1, f.t + dt / settings.flyDuration);
      if (f.t === 1 || !f.mesh.parent) {
        endFlight(i);
        continue;
      }
      const u = 1 - (1 - f.t) ** 3;
      f.mesh.position.copy(f.curve.getPointAt(u));
      f.curve.getTangentAt(u, tangent);
      tangent.set(tangent.x * 0.4, 1, tangent.z * 0.4).normalize(); // upright, tilted by horizontal motion
      f.mesh.quaternion.copy(lean.setFromUnitVectors(UP, tangent)).multiply(f.base);
      if (f.line) f.line.material.opacity = 0.9 * (1 - f.t);
    }
  }

  ctx.on('update', dt => {
    updateFlights(dt);
    updateHover(dt);
  });

  // ============================================================
  // GUI
  // ============================================================
  const folder = gui.addFolder('Interaction');
  folder.add(settings, 'hover').name('Hover effect').onChange(on => on || clearHover());
  folder.add(settings, 'hoverScale', 1, 1.2, 0.01).name('Hover scale');
  folder.add(settings, 'flyDuration', 0.2, 2, 0.05).name('Fly-in duration (s)');
  folder.add(settings, 'showPath').name('Show install path');
}
