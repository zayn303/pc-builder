/*
 * PC Builder 3D – camera.js
 * Two ways to move the main camera, switched with the C key:
 * orbit (OrbitControls + keyboard panning) and free fly (look
 * around with the right mouse button, fly with the keyboard).
 * In both, dragging with the wheel (middle button) held slides the
 * view over the floor plan like W A S D do.
 * All movement is scaled by delta time and stays inside the room.
 * Author:  Andrii Kolomiiets
 * Version: 3.1, 2026-12-01
 */
import { addMessages, t } from './i18n.js';
import { ROOM, guiLabel } from './environment.js';

addMessages({
  en: {
    'cam.title': 'Camera mode',
    'cam.free': 'Free-fly camera [C]',
    'cam.speed': 'Fly speed',
    'cam.sensitivity': 'Look sensitivity',
    'cam.toastFree': 'Free camera: hold the right mouse button to look around, W A S D to fly, Q / E down and up. C returns to the orbit camera.',
    'cam.toastOrbit': 'Orbit camera: drag to rotate, wheel to zoom, W A S D or dragging with the wheel held to move the view. C switches to the free camera.',
  },
  sk: {
    'cam.title': 'Režim kamery',
    'cam.free': 'Voľná kamera [C]',
    'cam.speed': 'Rýchlosť letu',
    'cam.sensitivity': 'Citlivosť otáčania',
    'cam.toastFree': 'Voľná kamera: držte pravé tlačidlo myši a rozhliadajte sa, W A S D let, Q / E dole a hore. C vráti orbitálnu kameru.',
    'cam.toastOrbit': 'Orbitálna kamera: ťahaním otáčate, kolieskom približujete, W A S D alebo ťahanie so stlačeným kolieskom posúva pohľad. C prepne na voľnú kameru.',
  },
});

const PAN_SPEED = 7;        // orbit mode: keyboard speed of the view (units per second)
const FLY_SPEED = 11;       // free mode: keyboard speed at the start (units per second, GUI)
const DRAG_STEP = 0.02;     // wheel-button drag: units the view moves per pixel dragged
const MIDDLE = 1;           // MouseEvent.button of the wheel
const MIDDLE_HELD = 4;      // its bit in MouseEvent.buttons
const TARGET_LIMIT = { min: [-8, -1, -3], max: [14, 8, 9] }; // where the orbit target may go (desk, side table and a little around)
const WALL_GAP = 2;         // the camera stays this far from walls and floor (clear of shelves and pictures)
const HEAD_ROOM = 4.8;      // and this far under the ceiling, below the pendant lamp
const MAX_DISTANCE = 22;    // orbit mode: farthest zoom out
const PIVOT_AHEAD = 6;      // free mode: the orbit target is kept this far in front of the camera
const PIVOT_Y = 0.4;        // back in orbit mode the target lands on this height when the camera looks down at it
const PITCH_LIMIT = 1.45;   // free mode: how far up or down the camera may look (rad)
const LOOK_STEP = 0.0035;   // free mode: radians per pixel at sensitivity 1
const WHEEL_PUSH = 0.12;    // free mode: speed gained per wheel unit
const EASE = 8;             // how fast the speed follows the keys (1/s)
const MOVE_KEYS = {         // key code → [right, up, forward]
  KeyW: [0, 0, 1], ArrowUp: [0, 0, 1], KeyS: [0, 0, -1], ArrowDown: [0, 0, -1],
  KeyA: [-1, 0, 0], ArrowLeft: [-1, 0, 0], KeyD: [1, 0, 0], ArrowRight: [1, 0, 0],
  KeyE: [0, 1, 0], Space: [0, 1, 0], KeyQ: [0, -1, 0], ShiftLeft: [0, -1, 0], ShiftRight: [0, -1, 0],
};

// True when a key press is meant for the 3D view: no modifier, no dialog
// open, focus not in a form field, a button, a UI window or the settings panel.
// in:  e – KeyboardEvent
function keyForScene(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return false;
  if (document.querySelector('.overlay:not([hidden]), dialog[open], [aria-modal="true"]:not([hidden])')) return false;
  return !document.activeElement?.closest('input, textarea, select, button, [contenteditable="true"], [data-ui], .lil-gui');
}

// in:  ctx – shared context from main.js; sets ctx.cameraMode and ctx.actions.toggleCamera
export function initCamera(ctx) {
  const { THREE, camera, controls, renderer, gui } = ctx;
  const canvas = renderer.domElement;
  const { clamp } = THREE.MathUtils;
  const settings = { free: false, speed: FLY_SPEED, sensitivity: 1 };
  const held = new Set();                 // codes of the movement keys that are down
  const velocity = new THREE.Vector3();   // current speed, eased towards the keys
  const wish = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  const step = new THREE.Vector3();
  const drag = new THREE.Vector2();       // wheel-button drag since the last frame (px)
  const euler = new THREE.Euler(0, 0, 0, 'YXZ'); // yaw (y), then pitch (x), no roll
  const aim = { yaw: 0, pitch: 0 };       // free mode: where the mouse wants to look
  let looking = false;                    // free mode: right button is held
  let dragging = false;                   // wheel button is held
  let orbitLimits = null;                 // polar limits of OrbitControls, parked during free mode

  ctx.cameraMode = 'orbit';
  controls.maxDistance = MAX_DISTANCE;
  controls.mouseButtons.MIDDLE = null;    // the wheel button slides the view here, OrbitControls must not dolly with it

  // ============================================================
  // Limits
  // ============================================================
  // Moves a point back into the room, WALL_GAP away from walls and floor, HEAD_ROOM under the ceiling
  // in:  p – Vector3, changed in place
  function clampToRoom(p) {
    p.x = clamp(p.x, ROOM.minX + WALL_GAP, ROOM.maxX - WALL_GAP);
    p.y = clamp(p.y, ROOM.floor + WALL_GAP, ROOM.ceiling - HEAD_ROOM);
    p.z = clamp(p.z, ROOM.minZ + WALL_GAP, ROOM.maxZ - WALL_GAP);
  }

  // Moves the orbit target back into its box
  // in:  p – Vector3, changed in place
  function clampTarget(p) {
    p.set(...p.toArray().map((v, i) => clamp(v, TARGET_LIMIT.min[i], TARGET_LIMIT.max[i])));
  }

  // Orbit mode, after every move of OrbitControls (mouse or keys): a target
  // outside its box takes the camera back with it, and the camera stops at the walls
  controls.addEventListener('change', () => {
    if (settings.free) return;
    step.copy(controls.target);
    clampTarget(controls.target);
    camera.position.add(step.subVectors(controls.target, step));
    clampToRoom(camera.position);
    camera.lookAt(controls.target);
  });

  // ============================================================
  // Switching between the modes
  // ============================================================
  // Unit vector the camera looks along, from its quaternion
  // out: forward – the shared Vector3
  function viewDirection() {
    return forward.set(0, 0, -1).applyQuaternion(camera.quaternion);
  }

  // Switches the mode, keeping the current view, and tells the player
  // in:  free – true for the fly camera, false for OrbitControls
  function setFree(free) {
    settings.free = free;
    ctx.cameraMode = free ? 'free' : 'orbit';
    controls.enabled = !free;
    looking = false;
    velocity.set(0, 0, 0);
    if (free) {
      // start from the current view; OrbitControls.update() keeps running in
      // main.js, so its polar limits must not push the fly camera around
      euler.setFromQuaternion(camera.quaternion);
      aim.yaw = euler.y;
      aim.pitch = clamp(euler.x, -PITCH_LIMIT, PITCH_LIMIT);
      orbitLimits = { minPolarAngle: controls.minPolarAngle, maxPolarAngle: controls.maxPolarAngle };
      Object.assign(controls, { minPolarAngle: 0, maxPolarAngle: Math.PI });
    } else {
      // orbit around the point on the desk the camera looks at, or a few
      // units ahead when it looks elsewhere, so the view does not jump
      const dir = viewDirection();
      const reach = dir.y < -0.05 ? clamp((camera.position.y - PIVOT_Y) / -dir.y, PIVOT_AHEAD / 2, MAX_DISTANCE) : PIVOT_AHEAD;
      controls.target.copy(camera.position).addScaledVector(dir, reach);
      clampTarget(controls.target);
      Object.assign(controls, orbitLimits);
    }
    freeBox.updateDisplay();
    ctx.ui?.toast(t(free ? 'cam.toastFree' : 'cam.toastOrbit'));
  }
  ctx.actions.toggleCamera = () => setFree(!settings.free);

  // ============================================================
  // Input: movement keys, C, right-button look, wheel-button drag, wheel
  // ============================================================
  window.addEventListener('keydown', e => {
    if (!keyForScene(e)) return;
    if (MOVE_KEYS[e.code]) {
      held.add(e.code);
      e.preventDefault(); // arrows and space would scroll the page
    } else if (e.code === 'KeyC' && !e.repeat) {
      ctx.actions.toggleCamera();
    }
  });
  window.addEventListener('keyup', e => held.delete(e.code));
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('mousedown', e => e.button === MIDDLE && e.preventDefault()); // no browser autoscroll
  canvas.addEventListener('pointerdown', e => {
    if (e.button === MIDDLE) {
      dragging = true;
      drag.set(0, 0);
    } else if (settings.free && e.button === 2) {
      looking = true;
      canvas.setPointerCapture(e.pointerId);
    }
  });
  canvas.addEventListener('pointermove', e => {
    if (!looking) return;
    aim.yaw -= e.movementX * LOOK_STEP * settings.sensitivity;
    aim.pitch = clamp(aim.pitch - e.movementY * LOOK_STEP * settings.sensitivity, -PITCH_LIMIT, PITCH_LIMIT);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, () => (looking = false));
  // the drag goes on over UI windows and ends with the first move after the button is let go, wherever that is
  window.addEventListener('pointermove', e => {
    dragging &&= (e.buttons & MIDDLE_HELD) !== 0;
    if (dragging) drag.set(drag.x + e.movementX, drag.y + e.movementY);
  });
  canvas.addEventListener('wheel', e => {
    if (!settings.free) return;
    e.preventDefault();
    velocity.addScaledVector(viewDirection(), -e.deltaY * WHEEL_PUSH); // a push along the view, eased out below
  }, { passive: false });

  // ============================================================
  // Every frame: ease the speed towards the held keys, add the
  // wheel-button drag and move
  // ============================================================
  // in:  dt – seconds since the last frame
  ctx.on('update', dt => {
    if (settings.free) {
      controls.enabled = false;         // another module may have switched OrbitControls back on
      const k = 1 - Math.exp(-dt * 25); // short ease of the look, hides mouse jitter
      euler.set(euler.x + (aim.pitch - euler.x) * k, euler.y + (aim.yaw - euler.y) * k, 0);
      camera.quaternion.setFromEuler(euler);
    }
    // "forward" on the floor plan; looking straight down it is the top of the picture
    if (viewDirection().setY(0).lengthSq() < 1e-4) forward.set(0, 1, 0).applyQuaternion(camera.quaternion).setY(0);
    forward.normalize();
    right.crossVectors(forward, camera.up).normalize();
    wish.set(0, 0, 0);
    for (const code of held) {
      const [r, up, f] = MOVE_KEYS[code];
      wish.addScaledVector(right, r).addScaledVector(forward, f);
      if (settings.free) wish.y += up;
    }
    if (wish.lengthSq() > 0) wish.setLength(settings.free ? settings.speed : PAN_SPEED);
    velocity.lerp(wish, 1 - Math.exp(-dt * EASE)); // frame-rate independent ease

    step.copy(velocity).multiplyScalar(dt);
    step.addScaledVector(right, drag.x * DRAG_STEP).addScaledVector(forward, -drag.y * DRAG_STEP); // drag right / up = D / W
    drag.set(0, 0);
    camera.position.add(step);
    if (settings.free) {
      clampToRoom(camera.position);
      controls.target.copy(camera.position).addScaledVector(viewDirection(), PIVOT_AHEAD);
    } else {
      controls.target.add(step); // the view slides; the 'change' listener applies the limits
    }
  });

  // ============================================================
  // GUI folder "Camera mode"
  // ============================================================
  const folder = guiLabel(gui.addFolder(''), 'cam.title');
  const freeBox = guiLabel(folder.add(settings, 'free'), 'cam.free').onChange(setFree);
  guiLabel(folder.add(settings, 'speed', 2, 30, 1), 'cam.speed');
  guiLabel(folder.add(settings, 'sensitivity', 0.2, 3, 0.1), 'cam.sensitivity');
  folder.close();
}
