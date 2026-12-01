/*
 * PC Builder 3D – views.js
 * Multiple cameras (lesson L11): one canvas split into the main view and
 * an "Inspection camera" inset with scissor + viewport, an orthographic
 * camera on a CatmullRom path, a CameraHelper and the "Cameras" lil-gui folder.
 * Author:  Andrii Kolomiiets
 * Version: 3.0, 2026-12-01
 */

const CASE_CENTER = [0, 0.35, 0.8]; // middle of the case interior
const HALF_HEIGHT = 1.8;            // half of the ortho view height at zoom 1
const NOWHERE = new DOMRect(-1, -1, 0, 0);
const MODES = ['Top-down', 'Orbit path'];

// ============================================================
// Keeps two camera properties apart for lil-gui: max >= min + minDif
// in:  obj – camera, minProp / maxProp – e.g. 'near' / 'far', minDif – gap
// ============================================================
class MinMaxGUIHelper {
  constructor(obj, minProp, maxProp, minDif) {
    this.obj = obj;
    this.minProp = minProp;
    this.maxProp = maxProp;
    this.minDif = minDif;
  }
  get min() { return this.obj[this.minProp]; }
  set min(v) {
    this.obj[this.minProp] = v;
    this.obj[this.maxProp] = Math.max(this.obj[this.maxProp], v + this.minDif);
  }
  get max() { return this.obj[this.maxProp]; }
  set max(v) {
    this.obj[this.maxProp] = v;
    this.min = this.min; // pushes min down if needed
  }
}

// in:  ctx – shared context from main.js; replaces ctx.render and ctx.mainViewRect
export function initViews(ctx) {
  const { THREE, scene, camera, renderer, viewport, gui } = ctx;
  const canvas = renderer.domElement;
  const center = new THREE.Vector3(...CASE_CENTER);
  const state = { inset: true, helper: false, mode: MODES[0], speed: 0.05 };
  let pathT = 0;

  // ============================================================
  // Inset element: frame with a title above the inspection view.
  // It sits over the canvas and takes the pointer, so OrbitControls
  // and part picking only react in the rest of the canvas.
  // ============================================================
  const inset = Object.assign(document.createElement('div'), { id: 'inset' });
  const title = Object.assign(document.createElement('div'), { className: 'inset-title' });
  const view = Object.assign(document.createElement('div'), { className: 'inset-view' });
  inset.append(title, view);
  viewport.append(inset);

  let overInset = false;
  window.addEventListener('pointermove', e => (overInset = inset.contains(e.target)), true);
  // Main view is the whole canvas, except while the pointer is over the inset
  // out: DOMRect used by main.js to aim the raycaster (empty = outside the view)
  ctx.mainViewRect = () => (overInset && !inset.hidden ? NOWHERE : canvas.getBoundingClientRect());

  // ============================================================
  // Inspection camera: orthographic, top-down or on a closed path
  // ============================================================
  const inspectCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1.5, 10);
  const helper = new THREE.CameraHelper(inspectCam);
  scene.add(helper);

  const path = new THREE.CatmullRomCurve3([
    [3.5, 2.5, 0.8], [2.5, 3.5, 4.3], [0, 2.2, 5.5], [-2.5, 3.5, 4.3],
    [-3.5, 2.5, 0.8], [-2.5, 3.5, -2.7], [0, 2.2, -3.9], [2.5, 3.5, -2.7],
  ].map(p => new THREE.Vector3(...p)), true);

  // Places the inspection camera for the current mode
  // in:  dt – seconds since the last frame (moves along the path)
  function placeInspection(dt) {
    if (state.mode === 'Top-down') {
      inspectCam.position.set(center.x, 6, center.z);
      inspectCam.up.set(1, 0, 0); // long side of the case runs across the inset
    } else {
      pathT = (pathT + dt * state.speed) % 1;
      path.getPointAt(pathT, inspectCam.position);
      inspectCam.up.set(0, 1, 0);
    }
    inspectCam.lookAt(center);
    inspectCam.updateMatrixWorld();
  }

  // Fits the ortho frustum to the inset size and refreshes the helper
  // in:  aspect – inset width / height
  function fitInspection(aspect) {
    inspectCam.left = -HALF_HEIGHT * aspect;
    inspectCam.right = HALF_HEIGHT * aspect;
    inspectCam.top = HALF_HEIGHT;
    inspectCam.bottom = -HALF_HEIGHT;
    inspectCam.updateProjectionMatrix();
    helper.update();
  }

  // Shows or hides the inset and its title
  function refreshInset() {
    inset.hidden = !state.inset;
    title.textContent = `Inspection camera · ${state.mode}`;
  }

  ctx.on('update', dt => state.inset && placeInspection(dt));

  // ============================================================
  // Rendering: two views on one canvas
  // ============================================================
  // Limits drawing to the element's area of the canvas (WebGL Y goes up)
  // in:  elem – DOM element over the canvas; out: its aspect ratio
  function setScissorForElement(elem) {
    const canvasRect = canvas.getBoundingClientRect();
    const elemRect = elem.getBoundingClientRect();
    const right = Math.min(elemRect.right, canvasRect.right) - canvasRect.left;
    const left = Math.max(0, elemRect.left - canvasRect.left);
    const bottom = Math.min(elemRect.bottom, canvasRect.bottom) - canvasRect.top;
    const top = Math.max(0, elemRect.top - canvasRect.top);
    const width = Math.min(canvasRect.width, right - left);
    const height = Math.min(canvasRect.height, bottom - top);
    const positiveYUpBottom = canvasRect.height - bottom;
    renderer.setScissor(left, positiveYUpBottom, width, height);
    renderer.setViewport(left, positiveYUpBottom, width, height);
    return width / height;
  }

  const renderMain = ctx.render;
  // Draws the main view on the full canvas, then the inset on top of it
  ctx.render = () => {
    renderer.setScissorTest(true);
    setScissorForElement(canvas);
    helper.visible = state.inset && state.helper;
    renderMain();
    if (state.inset) {
      fitInspection(setScissorForElement(view));
      helper.visible = false; // the camera does not see its own frustum
      renderer.render(scene, inspectCam);
    }
    renderer.setScissorTest(false);
  };

  // ============================================================
  // GUI folder "Cameras"
  // ============================================================
  const folder = gui.addFolder('Cameras');
  const updateMain = () => camera.updateProjectionMatrix();
  const mainNearFar = new MinMaxGUIHelper(camera, 'near', 'far', 0.1);
  folder.add(camera, 'fov', 10, 100, 1).name('Main fov').onChange(updateMain);
  folder.add(mainNearFar, 'min', 0.01, 10, 0.01).name('Main near').listen().onChange(updateMain);
  folder.add(mainNearFar, 'max', 1, 200, 0.1).name('Main far').listen().onChange(updateMain);
  folder.add(state, 'inset').name('Inspection inset').onChange(refreshInset);
  folder.add(state, 'mode', MODES).name('Inspection mode').onChange(refreshInset);
  folder.add(inspectCam, 'zoom', 0.5, 4, 0.05).name('Ortho zoom').onChange(() => inspectCam.updateProjectionMatrix());
  folder.add(state, 'speed', 0, 0.3, 0.01).name('Path speed');
  folder.add(state, 'helper').name('Camera helper');

  refreshInset();
}
