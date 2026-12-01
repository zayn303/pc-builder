/*
 * PC Builder 3D – thumbs.js
 * Shop pictures: renders the 3D model of a catalog part into a small PNG.
 * One hidden WebGL renderer with its own scene and lights is made on first
 * use and serves every picture; each part is drawn once and then answered
 * from a cache.
 * Author:  Andrii Kolomiiets
 * Version: 3.1, 2026-12-01
 */
import * as THREE from 'three';
import { makePart, textureCheckpoint } from './models.js';

// ============================================================
// Camera angle per kind of part
// dir  – direction from the model toward the camera
// roll – turn of the camera around its viewing axis in radians (long thin
//        parts lie across the diagonal of the picture and so come out larger)
// min  – smallest side of the pictured area in scene units, so that a smaller
//        variant of a part also looks smaller in its picture
// ============================================================
const VIEWS = {
  board: { dir: [0.3, 1, 0.55] },                // from above: the whole layout
  cpu: { dir: [0.1, 1, 0.45] },                  // from above: the printed lid
  stock: { dir: [0.5, 0.8, 0.8] },
  tower: { dir: [1, 0.35, 0.8] },                // from the side: fan and fin stack
  ram: { dir: [1, 0.3, 0.3], roll: -0.45 },      // the printed side of the stick
  ssd: { dir: [0.15, 1, 0.45], roll: -0.5 },     // from above: the label
  'ssd2.5"': { dir: [0.3, 1, 0.6] },
  gpu: { dir: [0.45, 0.4, 1] },                  // the fan side
  psu: { dir: [1, 0.75, 0.85], min: 2.1 },       // label, fan and rear panel; ATX fills the picture, SFX does not
};
const MARGIN = 1.06; // picture side ÷ model side: a thin empty border

// Picks the camera angle of a part; in: part, out: entry of VIEWS
function viewOf(part) {
  if (part.type === 'cooler') return VIEWS[part.kind === 'tower' ? 'tower' : 'stock'];
  return VIEWS[part.form === '2.5"' ? 'ssd2.5"' : part.type];
}

// ============================================================
// Stage: renderer, scene, lights and camera shared by all pictures
// ============================================================
let stage = null;

// Returns the stage, building it on first use, with the canvas set to size × size px.
// out: { renderer, scene, camera, key – the directional light }
function getStage(size) {
  if (!stage) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.setClearColor(0x000000, 0); // transparent background
    const scene = new THREE.Scene();
    const key = new THREE.DirectionalLight(0xffffff, 2.6);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x5a6270, 1.5), key);
    stage = { renderer, scene, key, camera: new THREE.OrthographicCamera() };
  }
  if (stage.renderer.domElement.width !== size) stage.renderer.setSize(size, size, false);
  return stage;
}

// Aims the camera at the model from the given angle and fits its square
// frustum around the model's bounding box measured in camera space, so the
// part fills the picture whatever its shape.
// in: camera – OrthographicCamera, model – Object3D at the origin, view – entry of VIEWS
function frame(camera, model, { dir, roll = 0, min = 0 }) {
  camera.position.set(...dir).setLength(20);
  camera.lookAt(0, 0, 0);
  camera.rotateZ(roll);
  camera.updateMatrixWorld();

  const bounds = new THREE.Box3(), point = new THREE.Vector3(), toCamera = new THREE.Matrix4();
  model.updateMatrixWorld(true);
  model.traverse(o => {
    if (!o.isMesh) return;
    toCamera.multiplyMatrices(camera.matrixWorldInverse, o.matrixWorld);
    const corners = o.geometry.attributes.position;
    for (let i = 0; i < corners.count; i++) bounds.expandByPoint(point.fromBufferAttribute(corners, i).applyMatrix4(toCamera));
  });
  const centre = bounds.getCenter(point);
  const half = (Math.max(bounds.max.x - bounds.min.x, bounds.max.y - bounds.min.y, min) / 2) * MARGIN;
  Object.assign(camera, {
    left: centre.x - half, right: centre.x + half, top: centre.y + half, bottom: centre.y - half,
    near: -bounds.max.z - 1, far: -bounds.min.z + 1, // the camera looks down its -z axis
  });
  camera.updateProjectionMatrix();
}

// ============================================================
// Pictures
// ============================================================
const cache = new Map(); // "part id|size" -> data URL

// Picture of a catalog part rendered from its 3D model.
// in:  part – catalog part, size – side of the square picture in px
// out: data URL of a PNG with a transparent background (cached per part and size)
export function partThumbnail(part, size = 160) {
  const id = `${part.id}|${size}`;
  if (!cache.has(id)) {
    const { renderer, scene, camera, key } = getStage(size);
    const release = textureCheckpoint(part);
    const model = makePart(part);
    scene.add(model);
    frame(camera, model, viewOf(part));
    key.position.set(-0.5, 0.9, 1).applyQuaternion(camera.quaternion); // from the upper left of the picture
    renderer.render(scene, camera);
    cache.set(id, renderer.domElement.toDataURL('image/png'));

    // the model was only needed for this one frame: free its geometries and the
    // textures printed for this part alone. Its materials are left to the garbage
    // collector: they hold no GPU memory, and disposing them would throw away the
    // compiled shader programs that the next picture reuses
    scene.remove(model);
    model.traverse(o => o.geometry?.dispose());
    release();
  }
  return cache.get(id);
}
