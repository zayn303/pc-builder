/*
 * PC Builder 3D – camera.js
 * Moving the main camera besides what OrbitControls does itself
 * (rotate, zoom): W A S D or the arrows slide the view over the
 * floor plan, and so does dragging with the wheel (middle button) held.
 * All movement is scaled by delta time and stays inside the room.
 * Author:  Andrii Kolomiiets
 * Version: 3.4, 2026-12-01
 */
import { ROOM } from './environment.js';

const PAN_SPEED = 7;        // keyboard speed of the view (units per second)
const DRAG_STEP = 0.02;     // wheel-button drag: units the view moves per pixel dragged
const MIDDLE = 1;           // MouseEvent.button of the wheel
const MIDDLE_HELD = 4;      // its bit in MouseEvent.buttons
const TARGET_LIMIT = { min: [-8, -1, -3], max: [14, 8, 9] }; // where the orbit target may go (desk, side table and a little around)
const WALL_GAP = 2;         // the camera stays this far from walls and floor (clear of shelves and pictures)
const HEAD_ROOM = 4.8;      // and this far under the ceiling, below the pendant lamp
const MAX_DISTANCE = 22;    // farthest zoom out
const EASE = 8;             // how fast the speed follows the keys (1/s)
const MOVE_KEYS = {         // key code → [right, forward]
  KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};

// True when a key press is meant for the 3D view: no modifier, no dialog
// open, focus not in a form field, a button, a UI window or the settings panel.
// in:  e – KeyboardEvent
function keyForScene(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return false;
  if (document.querySelector('.overlay:not([hidden]), dialog[open], [aria-modal="true"]:not([hidden])')) return false;
  return !document.activeElement?.closest('input, textarea, select, button, [contenteditable="true"], [data-ui], .lil-gui');
}

// in:  ctx – shared context from main.js
export function initCamera(ctx) {
  const { THREE, camera, controls, renderer } = ctx;
  const canvas = renderer.domElement;
  const { clamp } = THREE.MathUtils;
  const held = new Set();                 // codes of the movement keys that are down
  const velocity = new THREE.Vector3();   // current speed, eased towards the keys
  const wish = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  const step = new THREE.Vector3();
  const drag = new THREE.Vector2();       // wheel-button drag since the last frame (px)
  let dragging = false;                   // wheel button is held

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

  // After every move of OrbitControls (mouse or keys): a target outside its
  // box takes the camera back with it, and the camera stops at the walls
  controls.addEventListener('change', () => {
    step.copy(controls.target);
    clampTarget(controls.target);
    camera.position.add(step.subVectors(controls.target, step));
    clampToRoom(camera.position);
    camera.lookAt(controls.target);
  });

  // ============================================================
  // Input: movement keys, wheel-button drag
  // ============================================================
  window.addEventListener('keydown', e => {
    if (!keyForScene(e) || !MOVE_KEYS[e.code]) return;
    held.add(e.code);
    e.preventDefault(); // arrows would scroll the page
  });
  window.addEventListener('keyup', e => held.delete(e.code));
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('mousedown', e => e.button === MIDDLE && e.preventDefault()); // no browser autoscroll
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== MIDDLE) return;
    dragging = true;
    drag.set(0, 0);
  });
  // the drag goes on over UI windows and ends with the first move after the button is let go, wherever that is
  window.addEventListener('pointermove', e => {
    dragging &&= (e.buttons & MIDDLE_HELD) !== 0;
    if (dragging) drag.set(drag.x + e.movementX, drag.y + e.movementY);
  });

  // ============================================================
  // Every frame: ease the speed towards the held keys, add the
  // wheel-button drag and move
  // ============================================================
  // in:  dt – seconds since the last frame
  ctx.on('update', dt => {
    // "forward" on the floor plan; looking straight down it is the top of the picture
    if (forward.set(0, 0, -1).applyQuaternion(camera.quaternion).setY(0).lengthSq() < 1e-4) forward.set(0, 1, 0).applyQuaternion(camera.quaternion).setY(0);
    forward.normalize();
    right.crossVectors(forward, camera.up).normalize();
    wish.set(0, 0, 0);
    for (const code of held) {
      const [r, f] = MOVE_KEYS[code];
      wish.addScaledVector(right, r).addScaledVector(forward, f);
    }
    if (wish.lengthSq() > 0) wish.setLength(PAN_SPEED);
    velocity.lerp(wish, 1 - Math.exp(-dt * EASE)); // frame-rate independent ease

    step.copy(velocity).multiplyScalar(dt);
    step.addScaledVector(right, drag.x * DRAG_STEP).addScaledVector(forward, -drag.y * DRAG_STEP); // drag right / up = D / W
    drag.set(0, 0);
    camera.position.add(step);
    controls.target.add(step); // the view slides; the 'change' listener applies the limits
  });
}
