/*
 * PC Builder 3D – views.js
 * Multiple cameras (lesson L11): one canvas split into the main view and
 * an "Inspection camera" inset with scissor + viewport, an orthographic
 * camera on a CatmullRom path, a CameraHelper and the "Cameras" lil-gui folder.
 * The inset can be hidden (its own button, the GUI checkbox, ctx.views):
 * while hidden it is not rendered at all.
 * Author:  Andrii Kolomiiets
 * Version: 3.1, 2026-12-01
 */
import { addMessages, t, onLangChange } from './i18n.js';

addMessages({
  en: {
    'view.title': 'Inspection camera',
    'view.hide': 'Hide the inspection camera',
    'view.mode.top': 'Top-down',
    'view.mode.path': 'Orbit path',
    'view.gui': 'Cameras',
    'view.gui.fov': 'Main field of view',
    'view.gui.near': 'Main near',
    'view.gui.far': 'Main far',
    'view.gui.inset': 'Inspection camera',
    'view.gui.mode': 'Inspection mode',
    'view.gui.zoom': 'Ortho zoom',
    'view.gui.speed': 'Path speed',
    'view.gui.helper': 'Camera helper',
  },
  sk: {
    'view.title': 'Inšpekčná kamera',
    'view.hide': 'Skryť inšpekčnú kameru',
    'view.mode.top': 'Zhora',
    'view.mode.path': 'Oblet po dráhe',
    'view.gui': 'Kamery',
    'view.gui.fov': 'Hlavná: zorný uhol',
    'view.gui.near': 'Hlavná: blízka rovina',
    'view.gui.far': 'Hlavná: vzdialená rovina',
    'view.gui.inset': 'Inšpekčná kamera',
    'view.gui.mode': 'Režim inšpekčnej kamery',
    'view.gui.zoom': 'Ortografické priblíženie',
    'view.gui.speed': 'Rýchlosť obletu',
    'view.gui.helper': 'Pomocník kamery',
  },
});

const CASE_CENTER = [0, 0.35, 0.8]; // middle of the case interior
const HALF_HEIGHT = 1.8;            // half of the ortho view height at zoom 1
const NOWHERE = new DOMRect(-1, -1, 0, 0);
const MODES = ['top', 'path'];      // inspection camera: straight from above | flying around the case
const INSET_KEY = 'pcb-view-inset'; // localStorage: '0' while the player keeps the inset hidden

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

// in:  ctx – shared context from main.js; replaces ctx.render and ctx.mainViewRect,
//      sets ctx.views = { insetShown(), setInset(on) } and emits 'inset'(shown)
export function initViews(ctx) {
  const { THREE, scene, camera, renderer, gui } = ctx;
  const canvas = renderer.domElement;
  const center = new THREE.Vector3(...CASE_CENTER);
  const state = { inset: localStorage.getItem(INSET_KEY) !== '0', helper: false, mode: MODES[0], speed: 0.05 };
  let pathT = 0;

  // ============================================================
  // Inset element: frame with a title bar (hide button + title) above
  // the inspection view. It sits over the canvas and takes the pointer,
  // so OrbitControls and part picking only react in the rest of the canvas.
  // ============================================================
  const hideBtn = Object.assign(document.createElement('button'), { type: 'button', className: 'hide-btn' });
  const title = document.createElement('span');
  const bar = Object.assign(document.createElement('div'), { className: 'panel-bar' });
  const view = Object.assign(document.createElement('div'), { className: 'inset-view' });
  const inset = Object.assign(document.createElement('div'), { id: 'inset' });
  hideBtn.dataset.key = 'hide:inset';
  hideBtn.addEventListener('click', () => setInset(false));
  bar.append(hideBtn, title);
  inset.append(bar, view);
  ctx.ui.insetHost.append(inset); // ui.js keeps a place for it in the bottom-left column, under the legend

  let overInset = false;
  window.addEventListener('pointermove', e => (overInset = inset.contains(e.target)), true);
  // Main view is the whole canvas, except while the pointer is over the inset
  // out: DOMRect used by main.js to aim the raycaster (empty = outside the view)
  ctx.mainViewRect = () => (overInset && state.inset ? NOWHERE : canvas.getBoundingClientRect());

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
    if (state.mode === 'top') {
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

  // Shows or hides the inset element and writes its texts in the current language
  function refreshInset() {
    inset.hidden = !state.inset;
    title.textContent = `${t('view.title')} · ${t(`view.mode.${state.mode}`)}`;
    hideBtn.title = t('view.hide');
    hideBtn.setAttribute('aria-label', t('view.hide'));
  }

  // Shows or hides the inset (a hidden inset is not rendered), remembers
  // the choice and tells the other modules. in: on – true = shown
  function setInset(on) {
    state.inset = on;
    localStorage.setItem(INSET_KEY, on ? '1' : '0');
    refreshInset();
    insetBox.updateDisplay();
    ctx.emit('inset', on);
  }
  ctx.views = { insetShown: () => state.inset, setInset };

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
  // GUI folder "Cameras", built again in the new language when it changes
  // ============================================================
  const folder = gui.addFolder('');
  const updateMain = () => camera.updateProjectionMatrix();
  const mainNearFar = new MinMaxGUIHelper(camera, 'near', 'far', 0.1);
  let insetBox; // checkbox of the inset, kept in step by setInset()

  // Fills the folder with its controllers, named in the current language
  function buildFolder() {
    folder.controllersRecursive().forEach(controller => controller.destroy());
    folder.title(t('view.gui'));
    folder.add(camera, 'fov', 10, 100, 1).name(t('view.gui.fov')).onChange(updateMain);
    folder.add(mainNearFar, 'min', 0.01, 10, 0.01).name(t('view.gui.near')).listen().onChange(updateMain);
    folder.add(mainNearFar, 'max', 1, 200, 0.1).name(t('view.gui.far')).listen().onChange(updateMain);
    insetBox = folder.add(state, 'inset').name(t('view.gui.inset')).onChange(setInset);
    folder.add(state, 'mode', Object.fromEntries(MODES.map(mode => [t(`view.mode.${mode}`), mode]))).name(t('view.gui.mode')).onChange(refreshInset);
    folder.add(inspectCam, 'zoom', 0.5, 4, 0.05).name(t('view.gui.zoom')).onChange(() => inspectCam.updateProjectionMatrix());
    folder.add(state, 'speed', 0, 0.3, 0.01).name(t('view.gui.speed'));
    folder.add(state, 'helper').name(t('view.gui.helper'));
  }

  onLangChange(() => {
    buildFolder();
    refreshInset();
  });
  buildFolder();
  refreshInset();
  ctx.emit('inset', state.inset);
}
