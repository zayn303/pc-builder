/*
 * PC Builder 3D – steps.js
 * Manual assembly steps, each one a click with an animation and a
 * sound: the screwdriver and the thermal paste are picked up from the
 * desk and used on the marked spots (screws go in and come out again,
 * a screwed part stays in the case); CPU socket lever, power cables
 * drawn as CatmullRomCurve3 tubes, the mains plug, the PSU rocker
 * switch, and the power strip with its lead to the wall outlet.
 * Author:  Andrii Kolomiiets
 * Version: 3.3, 2026-12-01
 */
import * as THREE from 'three';
import { addMessages, t } from './i18n.js';
import { cableProblem } from './parts.js';
import { OUTLET } from './environment.js';
import { loadTools, makeCable, makePaste, makePlug, makePowerStrip, makeScrew, makeWallOutlet } from './models.js';

addMessages({
  en: {
    'step.screwIn': 'Screw in',
    'step.screwOut': 'Unscrew',
    'step.screwed.board': 'The motherboard is screwed in. Take the screws out with the screwdriver first.',
    'step.screwed.cooler': 'The cooler is screwed on. Take the screws out with the screwdriver first.',
    'step.screwed.ssd': 'The SSD is screwed in. Take the screw out with the screwdriver first.',
    'step.screwed.gpu': 'The graphics card is screwed in. Take the screws out with the screwdriver first.',
    'step.screwed.psu': 'The power supply is screwed in. Take the screws out with the screwdriver first.',
    'step.tool.screwdriver': 'Screwdriver',
    'step.tool.paste': 'Thermal paste',
    'step.toolPick': '{name} · click to pick up',
    'step.needScrewdriver': 'Pick up the screwdriver first.',
    'step.needPaste': 'Pick up the thermal paste first.',
    'step.leverOpen': 'Open the socket lever',
    'step.leverLock': 'Lock the socket lever',
    'step.openLeverFirst': 'Open the CPU socket lever first.',
    'step.unlockFirst': 'The processor is locked in the socket. Open the lever first.',
    'step.lockCpuFirst': 'Lock the processor with the socket lever before you mount the cooler.',
    'step.coolerInWay': 'The cooler is in the way. Take it off first.',
    'step.cpuLocked': 'Processor locked in the socket.',
    'step.applyPaste': 'Apply thermal paste',
    'step.cable.main': '24-pin motherboard cable',
    'step.cable.cpu': '8-pin CPU cable',
    'step.cable.gpu': 'Graphics card power cable',
    'step.cable.wall': 'Mains cable',
    'step.plugPick': '{name} · click to pick up',
    'step.plugPull': '{name} · click to unplug',
    'step.plugHere': 'Plug in here',
    'step.plugged': '{name} plugged in.',
    'step.noBoard': 'Install the motherboard first. This cable plugs into it.',
    'step.noGpu': 'There is no graphics card to plug this cable into.',
    'step.noPsu': 'Install the power supply first. The mains cable plugs into it.',
    'step.switchOn': 'Power supply switch: on (I)',
    'step.switchOff': 'Power supply switch: off (O)',
    'step.powerOff': 'Turn the PC off before you work inside it.',
  },
  sk: {
    'step.screwIn': 'Zaskrutkovať',
    'step.screwOut': 'Vyskrutkovať',
    'step.screwed.board': 'Základná doska je priskrutkovaná. Najprv vyskrutkujte skrutky skrutkovačom.',
    'step.screwed.cooler': 'Chladič je priskrutkovaný. Najprv vyskrutkujte skrutky skrutkovačom.',
    'step.screwed.ssd': 'SSD disk je priskrutkovaný. Najprv vyskrutkujte skrutku skrutkovačom.',
    'step.screwed.gpu': 'Grafická karta je priskrutkovaná. Najprv vyskrutkujte skrutky skrutkovačom.',
    'step.screwed.psu': 'Zdroj je priskrutkovaný. Najprv vyskrutkujte skrutky skrutkovačom.',
    'step.tool.screwdriver': 'Skrutkovač',
    'step.tool.paste': 'Teplovodivá pasta',
    'step.toolPick': '{name} · kliknutím vezmete do ruky',
    'step.needScrewdriver': 'Najprv vezmite do ruky skrutkovač.',
    'step.needPaste': 'Najprv vezmite do ruky teplovodivú pastu.',
    'step.leverOpen': 'Otvoriť páčku pätice',
    'step.leverLock': 'Zaistiť páčku pätice',
    'step.openLeverFirst': 'Najprv otvorte páčku pätice procesora.',
    'step.unlockFirst': 'Procesor je zaistený v pätici. Najprv otvorte páčku.',
    'step.lockCpuFirst': 'Pred montážou chladiča zaistite procesor páčkou pätice.',
    'step.coolerInWay': 'Chladič prekáža. Najprv ho odmontujte.',
    'step.cpuLocked': 'Procesor je zaistený v pätici.',
    'step.applyPaste': 'Naniesť teplovodivú pastu',
    'step.cable.main': '24-pinový kábel základnej dosky',
    'step.cable.cpu': '8-pinový kábel procesora',
    'step.cable.gpu': 'Napájací kábel grafickej karty',
    'step.cable.wall': 'Sieťový kábel',
    'step.plugPick': '{name} · kliknutím ho vezmete',
    'step.plugPull': '{name} · kliknutím ho odpojíte',
    'step.plugHere': 'Zapojiť sem',
    'step.plugged': '{name} je zapojený.',
    'step.noBoard': 'Najprv vložte základnú dosku. Tento kábel sa zapája do nej.',
    'step.noGpu': 'Nie je tu grafická karta, do ktorej by sa tento kábel dal zapojiť.',
    'step.noPsu': 'Najprv vložte zdroj. Sieťový kábel sa zapája doň.',
    'step.switchOn': 'Vypínač zdroja: zapnutý (I)',
    'step.switchOff': 'Vypínač zdroja: vypnutý (O)',
    'step.powerOff': 'Pred prácou vo vnútri počítač najprv vypnite.',
  },
});

const UP = new THREE.Vector3(0, 1, 0);
const FRONT = new THREE.Vector3(0, 0, 1);
const UPRIGHT = new THREE.Quaternion();
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const smooth = k => k * k * (3 - 2 * k);                            // ease in and out
const overshoot = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; // ease out, a little past the end
const bounce = k => (k < 0.7 ? (k / 0.7) ** 2 : 1 - 0.08 * Math.sin((Math.PI * (k - 0.7)) / 0.3)); // hit the end, spring back once

const MARK_COLOR = 0xffc83d;
const MARK_R = 0.075;     // radius of a marker ring
const MARK_LIFT = 0.012;  // a marker floats this far above its surface
const CLICK_TRAVEL = 5;   // px the pointer may move between press and release and still count as a click
const TOOL_Y = 1.75;      // height of the plane the tip of a held tool moves in (above the tallest cooler)
const TOOL_AREA = new THREE.Box3(V(-6, TOOL_Y, -4.5), V(12.6, TOOL_Y, 5.5)); // a held tool stays over desk and side table
const TOOL_MODES = ['idle', 'tool'];              // modes in which tools and their markers react to clicks
const NEEDS = { screwdriver: 'step.needScrewdriver', paste: 'step.needPaste' }; // text when the tool is not in the hand
const TABLE_TOPS = ['deskTop', 'sideTableTop'];   // a click on one of these puts the held tool back
const DESK_BACK = -4.5;   // z of the desk's back edge (its top is y = 0)
const FLOOR_Y = 0.09;     // a hanging cable does not sink below this height
const CARRY_Y = 1.6;      // height of the plane a carried plug moves in
const REACH = 5.5;        // how far a plug can be pulled from its source
const LEAD = 0.18;        // straight bit of cable at a port and behind a plug
const SCREW_START = 0.1;  // a new screw starts this far above its seat
const SCREW_TURNS = 2;
const SCREW_TIME = 0.34;  // seconds a screw turns in or out: as long as its sound in audio.js
const CORD_COLOR = 0x1d1f23; // mains leads
// Loose PSU plugs, in the PSU's coordinates: spot where the plug lies and the
// first two way-points of its cable (down to the tray, round the PSU's corner)
const PSU_REST = {
  main: { spot: [1.15, 0, 0.35], via: [[0.6, 0.21, -0.86], [0.84, 0.04, -0.8]] },
  gpu: { spot: [1.45, 0, -0.2], via: [[0.4, 0.08, -0.9], [0.91, 0.04, -0.87]] },
  cpu: { spot: [1.75, 0, -0.55], via: [[-0.15, 0.08, -0.94], [0.98, 0.06, -0.94]] },
};
// which part a cable plugs into: [slot id, port name, text when the part is missing]
const TARGETS = {
  main: ['board', 'main', 'step.noBoard'],
  cpu: ['board', 'cpu', 'step.noBoard'],
  gpu: ['gpu', 'power', 'step.noGpu'],
  wall: ['psu', 'wall', 'step.noPsu'],
};

// Bounding box of an object in its own coordinates or in those of a parent
// in:  obj – Object3D, frame – obj or one of its parents
// out: Box3
function localBox(obj, frame = obj) {
  frame.updateWorldMatrix(true, true);
  return new THREE.Box3().setFromObject(obj).applyMatrix4(frame.matrixWorld.clone().invert());
}

// Outward direction of the bounding-box face closest to a point of a part
// in:  box – Box3 of the part, local – Vector3, both in the part's coordinates
// out: unit Vector3 in the part's coordinates
function faceNormal(box, local) {
  const normal = V(0, 1, 0);
  let nearest = Infinity;
  for (const axis of ['x', 'y', 'z']) {
    for (const [side, sign] of [['min', -1], ['max', 1]]) {
      const gap = Math.abs(local[axis] - box[side][axis]);
      if (gap >= nearest) continue;
      nearest = gap;
      normal.set(0, 0, 0);
      normal[axis] = sign;
    }
  }
  return normal;
}

// World position of a point of a part standing in its slot
// in:  mesh – part root (a child of the scene), local – Vector3 in its coordinates,
//      grown – true: where the point is right now, while the hover effect scales the part
// out: Vector3
function pointOn(mesh, local, grown = false) {
  const point = local.clone();
  if (grown) point.multiply(mesh.scale);
  return point.applyQuaternion(mesh.quaternion).add(mesh.position);
}

// Invisible box around a thin object that makes it easy to click: it is not
// drawn (material.visible) but the raycaster still hits it; as a child it
// moves with the object.
// in:  obj – Object3D, margin – space around its bounding box
// out: the pad Mesh
function addPad(obj, margin) {
  const box = localBox(obj).expandByScalar(margin);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(...box.getSize(V()).toArray()), new THREE.MeshBasicMaterial({ visible: false }));
  box.getCenter(pad.position);
  obj.add(pad);
  return pad;
}

// Gives a cable mesh a new tube along a smooth curve; the old geometry is disposed
// in:  cable – Mesh from makeCable, points – [Vector3] the curve runs through,
//      segments – pieces along the tube (default: as many as it had)
function reshape(cable, points, segments = cable.geometry.parameters.tubularSegments) {
  const { radius, radialSegments } = cable.geometry.parameters;
  cable.geometry.dispose();
  cable.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), segments, radius, radialSegments);
}

// Frees an object made here together with its geometries and materials
// (stdMaterial: the original kept by lighting.js while another model is shown)
// in:  obj – Object3D
function dispose(obj) {
  obj.removeFromParent();
  obj.traverse(o => {
    o.geometry?.dispose();
    for (const m of new Set([o.material, o.userData.stdMaterial].flat().filter(Boolean))) {
      m.map?.dispose();
      m.dispose();
    }
  });
}

// in: ctx – shared context from main.js
export function initSteps(ctx) {
  const { scene, slotById } = ctx;
  const owned = new Map();  // id of every slot with a part in place -> { box: Box3 of the bare part, items: [{ remove() }] its markers
                            // and clickables, screws: holes with a screw in them or the screwdriver on its way to them }
  const extras = new Set(); // screws and paste blobs added to part meshes

  // Slot with a part in place, or null
  const at = id => (owned.has(id) ? slotById(id) : null);

  // Says no while the PC is running
  // out: true when the step must not happen
  function refused() {
    if (!ctx.game.powered) return false;
    warn('step.powerOff');
    return true;
  }

  // Warning toast with the error sound
  // in:  key – message key
  function warn(key) {
    ctx.ui?.toast(t(key), 'warn');
    ctx.audio?.play('error');
  }

  // Remembers something to remove when the part leaves its slot
  // in:  id – slot id, item – { remove() }
  function own(id, item) {
    owned.get(id).items.push(item);
  }

  // ============================================================
  // Animations: step(k) runs every frame with k going 0 → 1
  // ============================================================
  const anims = new Set(); // { t, duration, step, key, resolve }

  // Stops the animation of an object without finishing it
  // in:  key – the object given to animate()
  function stop(key) {
    for (const a of anims) {
      if (a.key !== key) continue;
      anims.delete(a);
      a.resolve(false);
    }
  }

  // in:  duration – seconds, step(k) – called each frame,
  //      key – object being animated; a new animation replaces its old one
  // out: Promise<bool>, true when it ran to the end
  function animate(duration, step, key) {
    if (key) stop(key);
    return new Promise(resolve => anims.add({ t: 0, duration, step, key, resolve }));
  }

  // in:  dt – frame time in seconds
  function updateAnims(dt) {
    for (const a of anims) {
      a.t = Math.min(1, a.t + dt / a.duration);
      a.step(a.t);
      if (a.t < 1) continue;
      anims.delete(a);
      a.resolve(true);
    }
  }

  // ============================================================
  // Markers: pulsing rings that show where to click next. Every
  // marker is a child of the part it sits on, so it moves and
  // grows with the part when the hover effect scales it. Ring and
  // inner disc are drawn by a small shader on one circle; the
  // hover glow tints material colours and leaves a ShaderMaterial
  // alone, so a marker keeps its colour on a glowing part.
  // ============================================================
  const markGeo = new THREE.CircleGeometry(MARK_R, 32);
  const markMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(MARK_COLOR) }, uPulse: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uPulse; // 0..1, the same for every marker
      varying vec2 vUv;
      void main() {
        float r = 2.0 * length(vUv - 0.5);    // 0 in the centre, 1 on the rim
        float rim = smoothstep(0.7, 0.74, r); // the outer quarter is the bright ring
        gl_FragColor = vec4(uColor, mix(0.1 + 0.2 * uPulse, 0.45 + 0.5 * uPulse, rim));
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const marks = new Set(); // { mesh, kind }

  // in:  part – part root the marker belongs to, pos – Vector3, normal – unit Vector3 the ring
  //      faces (both in the part's coordinates), kind – 'tool' (screws, paste) | 'hand' (lever) |
  //      'plug' (socket for the carried plug), opts – clickable options (onClick, tooltip, modes), size – scale
  // out: { remove() }
  function addMark(part, pos, normal, kind, opts, size = 1) {
    const mesh = new THREE.Mesh(markGeo, markMat);
    mesh.position.copy(pos).addScaledVector(normal, MARK_LIFT);
    mesh.quaternion.setFromUnitVectors(FRONT, normal);
    mesh.scale.setScalar(size);
    part.add(mesh);
    const mark = { mesh, kind };
    marks.add(mark);
    const click = ctx.clickables.add({ object: mesh, enabled: () => !ctx.game.powered, ...opts });
    return {
      remove() {
        if (!marks.delete(mark)) return;
        mesh.removeFromParent();
        click.remove();
      },
    };
  }

  // Shows the markers that can be used right now: tool markers stay as hints
  // while the hands are empty, the lever needs a bare hand, the socket marker
  // belongs to the carried plug
  // in:  time – seconds since start
  function updateMarks(time) {
    const { mode } = ctx;
    const steps = !ctx.game.powered && mode !== 'carry' && mode !== 'cable';
    const shown = { tool: steps, hand: steps && mode !== 'tool', plug: !ctx.game.powered && mode === 'cable' };
    for (const { mesh, kind } of marks) mesh.visible = shown[kind];
    markMat.uniforms.uPulse.value = 0.5 + 0.5 * Math.sin(time * 6);
  }

  // The hover effect of interaction.js follows the clickable under the pointer
  // and knows only part roots. Markers, lever and switch are clickables inside a
  // part: without this the part would shrink back under the pointer and pull
  // them away with it. So right after such a 'hover' their part is named instead.
  // in:  object – clickable under the pointer or null
  ctx.on('hover', object => {
    if (!object || object.userData.part) return;
    let part = object.parent;
    while (part && !part.userData.part) part = part.parent;
    if (part) queueMicrotask(() => ctx.emit('hover', part));
  });

  // ============================================================
  // Tools: screwdriver and paste syringe lie right of the case,
  // where no UI panel covers them in the start view. A click takes
  // one into the hand (mode 'tool', ctx.tool): its tip follows the
  // pointer until Esc, a click on a table top or the other tool
  // puts it back. Each tool has its own queue of jobs, so quick
  // clicks on several screws are done one after another.
  // ============================================================
  const tools = {};      // name -> { name, mesh, home: { pos, quat }, queue: Promise, waiting: jobs not finished }
  const toolPlane = new THREE.Plane(UP, -TOOL_Y);
  const toolGoal = V();  // where the tip of the held tool is heading
  const finder = new THREE.Raycaster();
  finder.camera = ctx.camera;
  let inHand = null;     // tool the player holds
  let lastMove = null;   // latest pointermove event

  // Lays a loaded tool on its side on the desk and makes it clickable
  // in:  name – 'screwdriver' | 'paste', mesh – Object3D (tip at the origin, pointing −y),
  //      x, z – place of the tip on the desk, yaw – turn around y in radians
  function addTool(name, mesh, x, z, yaw) {
    mesh.quaternion.setFromAxisAngle(UP, yaw).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2));
    mesh.position.set(x, 0, z);
    scene.add(mesh);
    mesh.position.y = -new THREE.Box3().setFromObject(mesh).min.y;
    addPad(mesh, 0.05);
    const tool = { name, mesh, home: { pos: mesh.position.clone(), quat: mesh.quaternion.clone() }, queue: Promise.resolve(), waiting: 0 };
    tools[name] = tool;
    ctx.clickables.add({
      object: mesh,
      modes: TOOL_MODES,
      enabled: () => inHand !== tool,
      tooltip: () => t('step.toolPick', { name: t(`step.tool.${name}`) }),
      onClick: (hit, event) => pickTool(tool, event),
    });
  }

  loadTools().then(({ screwdriver, pasteTube }) => {
    addTool('screwdriver', screwdriver, 4, 0.3, -0.2);
    addTool('paste', pasteTube, 4.8, 0.6, 0.3);
  });

  // Flies a tool along a CatmullRomCurve3: level or over a hump, then down onto the spot
  // in:  tool – entry of tools, pos – Vector3 world for the tip, quat – final rotation
  // out: Promise resolved on arrival
  function flyTool(tool, pos, quat) {
    const { mesh } = tool;
    const from = mesh.position.clone();
    const turnFrom = mesh.quaternion.clone();
    const top = Math.max(from.y, pos.y + 0.3, Math.min(from.y, pos.y) + 0.7); // a tool held high just comes down
    const curve = new THREE.CatmullRomCurve3([from, from.clone().lerp(pos, 0.5).setY(top), pos.clone().setY(pos.y + 0.3), pos.clone()]);
    const duration = THREE.MathUtils.clamp(from.distanceTo(pos) * 0.14, 0.3, 0.65);
    return animate(duration, k => {
      const e = smooth(k);
      curve.getPointAt(e, mesh.position);
      mesh.quaternion.slerpQuaternions(turnFrom, quat, e);
    }, mesh);
  }

  // Queues a job for a tool. After its last job a tool in the hand follows the
  // pointer again, a tool put down meanwhile flies to its place.
  // in:  tool – entry of tools, job(tool) – async function doing the work
  function useTool(tool, job) {
    tool.waiting++;
    tool.queue = tool.queue
      .then(async () => {
        await job(tool);
        if (--tool.waiting === 0 && inHand !== tool) flyTool(tool, tool.home.pos, tool.home.quat);
      })
      .catch(error => console.error(error));
  }

  // Click on a lying tool: takes it into the hand; the tool held before goes back
  // in:  tool – entry of tools, event – the click's PointerEvent
  function pickTool(tool, event) {
    if (refused()) return;
    putBack();
    if (!tool.waiting) stop(tool.mesh); // it may still be on its way home
    inHand = tool;
    ctx.tool = tool.name;
    lastMove = event;
    toolGoal.copy(tool.mesh.position).setY(TOOL_Y);
    ctx.setMode('tool');
    ctx.audio?.play('pickup');
  }

  // Ends tool mode (Esc, click on a table top, other tool, power on, reset).
  // The mode is idle again at once; the tool flies to its place, after the
  // screws it still has to turn.
  function putBack() {
    if (!inHand) return;
    const tool = inHand;
    inHand = null;
    ctx.tool = null;
    if (ctx.mode === 'tool') ctx.setMode('idle');
    ctx.audio?.play('drop');
    if (!tool.waiting) flyTool(tool, tool.home.pos, tool.home.quat);
  }

  // Says whether a step that needs a tool may happen now
  // in:  name – 'screwdriver' | 'paste'
  // out: true when the PC is off and that tool is in the hand; otherwise the player is told why not
  function ready(name) {
    if (refused()) return false;
    if (ctx.tool !== name) warn(NEEDS[name]);
    return ctx.tool === name;
  }

  // out: true when the first thing a ray meets, apart from the held tool, is a table top
  // in:  ray – pointer ray
  function meetsTable(ray) {
    finder.ray.copy(ray);
    const hit = finder.intersectObjects(scene.children, true).find(({ object }) => {
      for (let o = object; o; o = o.parent) if (o === inHand.mesh) return false;
      return object.isMesh;
    });
    return TABLE_TOPS.includes(hit?.object.name);
  }

  // The held tool glides after the pointer: its tip on the tool plane, the
  // handle tipped to the right and toward the viewer like in a right hand.
  // Recomputed from the latest pointer position, so it also follows camera moves.
  // in:  dt – frame time in seconds
  function updateTool(dt) {
    if (inHand && ctx.mode !== 'tool') putBack(); // somebody else changed the mode
    if (!inHand || inHand.waiting) return;
    const { mesh } = inHand;
    const ray = lastMove && ctx.pointerRay(lastMove);
    if (ray?.intersectPlane(toolPlane, toolGoal)) TOOL_AREA.clampPoint(toolGoal, toolGoal);
    const right = V().setFromMatrixColumn(ctx.camera.matrixWorld, 0);
    const toViewer = ctx.camera.position.clone().sub(mesh.position).setY(0).normalize();
    const handle = UP.clone().addScaledVector(right, 0.5).addScaledVector(toViewer, 0.2).normalize();
    const k = 1 - Math.exp(-16 * dt);
    mesh.position.lerp(toolGoal, k);
    mesh.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(UP, handle), k);
  }

  // ============================================================
  // Screws: every hole of a placed part shows a marker ring until
  // the screwdriver drives a screw into it. A click on that screw
  // with the screwdriver takes it out again and the ring is back.
  // A part with a screw in it stays in the case (remove guard).
  // ============================================================
  const gripMat = new THREE.MeshBasicMaterial({ visible: false }); // not drawn, the raycaster still hits it

  // Puts a marker on every screw hole of a part that has just been placed
  // in:  slot
  function addScrews(slot) {
    const holes = slot.mesh.userData.screws;
    if (!holes) return;
    slot.flags.screws = 0;
    slot.flags.screwsNeeded = holes.length;
    for (const pos of holes) {
      const hole = { pos, screw: null, click: null };
      own(slot.id, { remove: () => hole.click?.remove() });
      openHole(slot, hole);
    }
  }

  // Marker ring on a free hole: a click with the screwdriver drives a screw in
  // in:  slot, hole – { pos: Vector3 in the part's coordinates (all holes face up), screw: the screw
  //      sitting in it or null, click: { remove() } of what is clicked there now, null while the screwdriver works }
  function openHole(slot, hole) {
    hole.click = addMark(slot.mesh, hole.pos, UP, 'tool', {
      modes: TOOL_MODES,
      tooltip: () => t('step.screwIn'),
      onClick: () => ready('screwdriver') && turnScrew(slot, hole),
    });
  }

  // Invisible disc over a driven screw, as wide as a marker ring: with a tool in
  // the hand a click on it takes the screw out. A bare hand clicks through it to
  // the part, and the remove guard says what holds the part.
  // in:  slot, hole
  function gripScrew(slot, hole) {
    const grip = new THREE.Mesh(markGeo, gripMat);
    grip.position.copy(hole.pos).setY(hole.pos.y + hole.screw.userData.head + MARK_LIFT);
    grip.quaternion.setFromUnitVectors(FRONT, UP);
    slot.mesh.add(grip);
    const click = ctx.clickables.add({
      object: grip,
      modes: ['tool'],
      tooltip: () => t('step.screwOut'),
      onClick: () => ready('screwdriver') && turnScrew(slot, hole),
    });
    hole.click = {
      remove() {
        grip.removeFromParent();
        click.remove();
      },
    };
  }

  // The screwdriver dips to a hole and turns a screw: a new one appears above a
  // free hole and goes down into it, the one sitting there comes up and is gone
  // in:  slot, hole
  function turnScrew(slot, hole) {
    const visit = owned.get(slot.id);
    const out = !!hole.screw;
    hole.click.remove();
    hole.click = null;
    if (!out) visit.screws++;
    useTool(tools.screwdriver, async tool => {
      if (owned.get(slot.id) !== visit) return; // the part was taken out meanwhile
      const screw = hole.screw ?? makeScrew();
      const head = V(0, localBox(screw).max.y, 0);
      const seat = hole.pos.y + screw.userData.head - head.y; // the shaft sinks in, the head rests on the surface
      if (!out) {
        screw.position.copy(hole.pos).setY(seat + SCREW_START);
        slot.mesh.add(screw);
        extras.add(screw);
      }

      // keeps the screwdriver's tip on the turning screw head
      const hold = () => {
        if (!screw.parent) return;
        screw.updateWorldMatrix(true, false);
        tool.mesh.position.copy(head).applyMatrix4(screw.matrixWorld);
        screw.getWorldQuaternion(tool.mesh.quaternion);
      };
      screw.updateWorldMatrix(true, false);
      await flyTool(tool, head.clone().applyMatrix4(screw.matrixWorld), UPRIGHT);
      ctx.audio?.play(out ? 'unscrew' : 'screw');
      await animate(SCREW_TIME, k => {
        const depth = out ? 1 - k : k; // 0: above the hole, 1: seated
        screw.position.y = seat + SCREW_START * (1 - depth);
        screw.rotation.y = -depth * SCREW_TURNS * Math.PI * 2;
        hold();
      });
      if (owned.get(slot.id) !== visit) return;
      if (out) {
        extras.delete(screw);
        dispose(screw);
        hole.screw = null;
        visit.screws--;
        slot.flags.screws--;
        openHole(slot, hole);
      } else {
        hole.screw = screw;
        slot.flags.screws++;
        gripScrew(slot, hole);
      }
      ctx.emit('buildChanged');
    });
  }

  // ============================================================
  // CPU socket lever and thermal paste
  // ============================================================
  const hints = { lever: null, paste: null }; // markers that come and go with the build state
  let pasting = null;                         // owned entry of the CPU the syringe is working on

  // Shows the lever marker when the lever is the next thing to move and
  // the paste marker once the CPU is locked and still bare
  function refreshHints() {
    hints.lever?.remove();
    hints.paste?.remove();
    hints.lever = hints.paste = null;
    const board = at('board');
    const cpu = at('cpu');
    if (board?.mesh.userData.lever && !at('cooler') && !!cpu === board.flags.leverOpen) {
      const box = localBox(board.mesh.userData.lever, board.mesh);
      hints.lever = addMark(board.mesh, box.getCenter(V()).setY(box.max.y), UP, 'hand', { tooltip: leverTip, onClick: toggleLever });
    }
    if (cpu?.flags.locked && !cpu.flags.paste && pasting !== owned.get('cpu') && !at('cooler')) {
      const { box } = owned.get('cpu');
      hints.paste = addMark(cpu.mesh, box.getCenter(V()).setY(box.max.y), UP, 'tool', {
        modes: TOOL_MODES,
        tooltip: () => t('step.applyPaste'),
        onClick: () => ready('paste') && applyPaste(cpu),
      });
    }
  }

  const leverTip = () => t(slotById('board').flags.leverOpen ? 'step.leverLock' : 'step.leverOpen');

  // Makes the thin lever of a freshly placed board clickable; the pad around
  // the arm swings with it
  // in:  slot – the board slot
  function addLever(slot) {
    const { lever, leverClosed } = slot.mesh.userData;
    slot.flags.leverOpen = false;
    lever.rotation.x = leverClosed;
    const pad = addPad(lever, 0.04);
    own(slot.id, { remove: () => dispose(pad) });
    own(slot.id, ctx.clickables.add({ object: lever, onClick: toggleLever, tooltip: leverTip }));
  }

  // Swings the retention lever; closing it over a CPU locks the CPU
  function toggleLever() {
    const board = at('board');
    const cpu = at('cpu');
    if (!board || refused()) return;
    if (at('cooler')) return warn('step.coolerInWay');
    const open = (board.flags.leverOpen = !board.flags.leverOpen);
    if (cpu) cpu.flags.locked = !open;
    ctx.audio?.play('lever');
    ctx.emit('buildChanged');
    refreshHints();

    const { lever, leverOpen, leverClosed } = board.mesh.userData;
    const from = lever.rotation.x;
    const to = open ? leverOpen : leverClosed;
    animate(0.35, k => (lever.rotation.x = from + (to - from) * (open ? overshoot(k) : bounce(k))), lever).then(done => {
      if (!done || !at('board')) return;
      if (!open && cpu?.flags.locked) {
        ctx.audio?.play('latch');
        ctx.ui?.toast(t('step.cpuLocked'), 'ok');
      }
      refreshHints(); // the marker follows the lever's new position
    });
  }

  // The syringe dips to the CPU lid and a blob of paste grows on it
  // in:  slot – the CPU slot
  function applyPaste(slot) {
    const { mesh } = slot;
    const visit = (pasting = owned.get(slot.id));
    refreshHints();
    useTool(tools.paste, async tool => {
      if (owned.get(slot.id) !== visit) return;
      const blob = makePaste();
      const height = localBox(blob).max.y;
      blob.position.copy(visit.box.getCenter(V())).setY(visit.box.max.y);
      blob.scale.setScalar(0.01);
      mesh.add(blob);
      extras.add(blob);

      const spot = mesh.localToWorld(blob.position.clone());
      await flyTool(tool, spot.clone().setY(spot.y + 0.02), UPRIGHT);
      ctx.audio?.play('paste');
      await animate(0.5, k => {
        blob.scale.setScalar(Math.max(0.01, k));
        tool.mesh.position.setY(spot.y + 0.02 + height * k);
      });
      if (owned.get(slot.id) !== visit) return;
      slot.flags.paste = true;
      if (at('cooler')) squashPaste();
      ctx.emit('buildChanged');
      refreshHints();
    });
  }

  // The cooler presses the paste blob flat
  function squashPaste() {
    const blob = at('cpu')?.mesh.children.find(o => extras.has(o));
    if (blob) animate(0.2, k => blob.scale.set(1 + 0.9 * k, 1 - 0.92 * k, 1 + 0.9 * k), blob);
  }

  // ============================================================
  // PSU rocker switch
  // ============================================================
  const switchTip = () => t(slotById('psu').flags.switchOn ? 'step.switchOn' : 'step.switchOff');

  // Rocks the switch to the other side
  function toggleSwitch() {
    const psu = at('psu');
    if (!psu || refused()) return;
    const on = (psu.flags.switchOn = !psu.flags.switchOn);
    const { switch: rocker, switchOn, switchOff } = psu.mesh.userData;
    const from = rocker.rotation.x;
    const to = on ? switchOn : switchOff;
    animate(0.12, k => (rocker.rotation.x = from + (to - from) * smooth(k)), rocker);
    ctx.audio?.play('switch');
    ctx.emit('buildChanged');
  }

  // ============================================================
  // Mains: power strip on the desk right of the case, wall outlet
  // on the back wall under the desk and the strip's own lead
  // between them
  // ============================================================
  const cableGroup = new THREE.Group();
  scene.add(cableGroup);

  const strip = makePowerStrip();
  strip.position.set(2.3, 0, 4.05);
  const outlet = makeWallOutlet();
  outlet.position.copy(OUTLET.pos);
  outlet.quaternion.setFromUnitVectors(FRONT, OUTLET.normal);
  const wallPlug = makePlug('mains');
  wallPlug.quaternion.setFromUnitVectors(UP, OUTLET.normal); // its back points out of the wall
  cableGroup.add(strip, outlet, wallPlug);
  cableGroup.updateMatrixWorld();
  wallPlug.position.copy(outlet.localToWorld(outlet.userData.port.clone()));
  const route = cordRoute();
  const cord = makeCable(route, CORD_COLOR);
  reshape(cord, route, 240); // fine enough for the bend round the desk edge
  cableGroup.add(cord);

  // Way-points of the strip's lead: off its rear end, along the desk, round the
  // back edge, down behind the desk and in a bend into the back of the wall plug
  // out: [Vector3]
  function cordRoute() {
    const start = V(strip.position.x, 0.2, new THREE.Box3().setFromObject(strip).min.z);
    const end = wallPlug.position.clone().addScaledVector(OUTLET.normal, localBox(wallPlug).max.y);
    const x = (start.x + end.x) / 2; // where the lead crosses the desk edge
    const drop = DESK_BACK - 0.05;   // it hangs this close to the back of the desk top
    return [
      start, V(start.x, 0.1, start.z - 0.3), V(start.x + 0.1, 0.04, start.z - 0.8),
      V(x, 0.04, DESK_BACK + 1.2), V(x, 0.04, DESK_BACK + 0.3), V(x, 0.03, DESK_BACK - 0.03), V(x, -0.25, drop),
      V((x + end.x) / 2, (end.y - 0.25) / 2, drop), V(end.x, end.y + 0.4, drop - 0.01),
      end.clone().addScaledVector(OUTLET.normal, LEAD), end,
    ];
  }

  // ============================================================
  // Cables: each one is a tube along a CatmullRomCurve3 through
  // [source port, lead, 3 way-points, lead, back of the plug].
  // The way-points sag freely while the plug is carried and move
  // to a tidy route when it is plugged in or put down.
  // ============================================================
  const plugs = {};      // kind -> { kind, mesh, back, cable, from, rest, mids, state, goal, seat, click }
  const carryPlane = new THREE.Plane(UP, -CARRY_Y);
  let held = null;       // plug in the hand
  let targetMark = null; // marker on the socket it goes into
  let pressed = null;    // { x, y, held, tool } of the last pointer press

  // Where the cable of a plug leaves the plug: the top of its back
  // in:  plug
  // out: { top: Vector3 world, dir: unit Vector3 pointing out of the plug's back }
  function plugBack({ mesh, back }) {
    const dir = UP.clone().applyQuaternion(mesh.quaternion);
    return { top: mesh.position.clone().addScaledVector(dir, back * mesh.scale.y), dir };
  }

  // Way-points of a cable hanging freely between its port and its plug
  // in:  plug
  // out: [Vector3 × 3]
  function looseMids(plug) {
    const { top, dir } = plugBack(plug);
    const a = plug.from.pos.clone().addScaledVector(plug.from.dir, LEAD);
    const b = top.addScaledVector(dir, LEAD);
    const sag = 0.1 + 0.3 * THREE.MathUtils.clamp(1 - a.distanceTo(b) / REACH, 0, 1);
    return [0.25, 0.5, 0.75].map(k => {
      const p = a.clone().lerp(b, k);
      return p.setY(Math.max(FLOOR_Y, p.y - sag * Math.sin(Math.PI * k)));
    });
  }

  // Rebuilds the tube of a cable from the plug's pose and way-points
  // in:  plug
  function drawCable(plug) {
    const { top, dir } = plugBack(plug);
    const { pos, dir: out } = plug.from;
    reshape(plug.cable, [pos, pos.clone().addScaledVector(out, LEAD), ...plug.mids, top.clone().addScaledVector(dir, LEAD), top]);
  }

  // Socket a plug goes into
  // in:  kind – 'main' | 'cpu' | 'gpu' | 'wall'
  // out: { mesh /* part root */, local, normal /* socket and its outward direction in the part's coordinates */,
  //        pos, dir /* the same in the world, part at rest */ } or null when the part is missing
  function targetOf(kind) {
    const [slotId, port] = TARGETS[kind];
    const mesh = at(slotId)?.mesh;
    const local = mesh?.userData.ports?.[port];
    if (!local) return null;
    const normal = slotId === 'board' ? UP.clone() : faceNormal(owned.get(slotId).box, local);
    return { mesh, local, normal, pos: pointOn(mesh, local), dir: normal.clone().applyQuaternion(mesh.quaternion) };
  }

  // Tidy route of a plugged-in cable (based on where real builders run them)
  // in:  plug, target – from targetOf()
  // out: [Vector3 × 3]
  function seatMids(plug, target) {
    const { pos: a } = plug.from;
    const b = target.pos;
    const gpu = at('gpu');
    const gpuBox = gpu && owned.get('gpu').box.clone().translate(gpu.mesh.position);
    switch (plug.kind) {
      case 'main': { // along the front wall, over a long graphics card
        const y = gpuBox && gpuBox.max.x > 1.2 ? gpuBox.max.y + 0.15 : 0.6;
        return [V(0.45, 0.7, 1.6), V(1.27, y, 1.3), V(1.27, Math.max(y - 0.1, b.y + 0.4), 0.3)];
      }
      case 'cpu': // along the rear wall to the top-left corner of the board
        return [V(-1.25, 0.8, 1.45), V(-1.33, 0.9, 0.2), V(-1.3, 0.85, b.z + 0.25)];
      case 'gpu': // short arc up to the top edge of the card
        return [V(a.x, 0.95, a.z - 0.3), V((a.x + b.x) / 2, b.y + 0.5, (a.z + b.z) / 2 + 0.2), V(b.x, b.y + 0.55, b.z + 0.3)];
      default: // mains: off the end of the strip, along the desk in front of the case, up to the inlet
        return [V(a.x - 0.45, 0.3, b.z + 0.7), V((a.x + b.x) / 2, 0.06, b.z + 0.95), V(b.x + 0.1, 0.25, b.z + 0.85)];
    }
  }

  // Moves a plug to a pose while its cable settles into a route
  // in:  plug, pose – { pos, quat, dir /* side it arrives from */ }, mids – [Vector3 × 3], state – state on arrival
  // out: Promise<bool>, true when it arrived
  function movePlug(plug, pose, mids, state) {
    const { position, quaternion, scale } = plug.mesh;
    const from = position.clone();
    const turnFrom = quaternion.clone();
    const midsFrom = plug.mids.map(m => m.clone());
    plug.state = 'moving';
    scale.setScalar(1);
    return animate(0.3, k => {
      const e = smooth(k);
      position.lerpVectors(from, pose.pos, e).addScaledVector(pose.dir, 0.25 * Math.sin(Math.PI * e));
      quaternion.slerpQuaternions(turnFrom, pose.quat, e);
      plug.mids.forEach((m, i) => m.lerpVectors(midsFrom[i], mids[i], e));
      drawCable(plug);
    }, plug).then(done => {
      if (done) plug.state = state;
      return done;
    });
  }

  // Pose of a plug lying flat on a surface, its cable end towards a point
  // in:  mesh – the plug, x, z – place, y – surface height, towards – Vector3 the cable comes from
  // out: { pos, quat, dir /* side a plug is put down from */ }
  function lying(mesh, x, y, z, towards) {
    const size = localBox(mesh).getSize(V());
    const dir = V(towards.x - x, 0, towards.z - z).normalize();
    // the plug's own y axis points along dir, its thinner side faces up
    const basis = size.x < size.z ? [UP, dir, UP.clone().cross(dir)] : [dir.clone().cross(UP), dir, UP];
    mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(...basis));
    mesh.position.set(x, y, z);
    mesh.position.y -= new THREE.Box3().setFromObject(mesh).min.y - y;
    return { pos: mesh.position.clone(), quat: mesh.quaternion.clone(), dir: UP };
  }

  // Makes a loose plug with its cable
  // in:  kind, from – { pos, dir } source port in world coordinates, spot – [x, y, z] where it lies when loose,
  //      via – [Vector3 × 2] first way-points of the loose cable, color – cable colour
  function addPlug(kind, from, [x, y, z], via, color) {
    const mesh = makePlug(kind);
    const back = localBox(mesh).max.y;
    const rest = lying(mesh, x, y, z, via[1]);
    const plug = { kind, mesh, back, from, rest, state: 'rest', goal: V(), seat: null };
    const { top, dir } = plugBack(plug);
    rest.mids = [...via, via[1].clone().lerp(top.addScaledVector(dir, LEAD), 0.55).setY(top.y)];
    plug.mids = rest.mids.map(m => m.clone());
    plug.cable = makeCable([from.pos, mesh.position], color);
    drawCable(plug);
    cableGroup.add(mesh, plug.cable);
    plug.click = ctx.clickables.add({
      object: mesh,
      onClick: (hit, event) => clickPlug(plug, event),
      tooltip: () => t(plug.state === 'in' ? 'step.plugPull' : 'step.plugPick', { name: t(`step.cable.${kind}`) }),
    });
    plugs[kind] = plug;
  }

  // Loose plugs of a freshly placed PSU: they lie on the tray beside it,
  // their cables run round its corner in three lanes
  // in:  slot – the PSU slot
  function addPsuPlugs(slot) {
    const { mesh } = slot;
    const { box } = owned.get(slot.id);
    for (const [kind, { spot, via }] of Object.entries(PSU_REST)) {
      const local = mesh.userData.ports?.[kind];
      if (!local) continue;
      const from = { pos: pointOn(mesh, local), dir: faceNormal(box, local).applyQuaternion(mesh.quaternion) };
      addPlug(kind, from, pointOn(mesh, V(...spot)).toArray(), via.map(p => pointOn(mesh, V(...p))));
    }
  }

  // Mains cable: one end sits in the power strip, the loose end lies next to it
  function addWallPlug() {
    const pos = strip.localToWorld(strip.userData.port.clone());
    addPlug('wall', { pos, dir: UP.clone() }, [pos.x + 1.6, 0, pos.z - 0.3], [V(pos.x + 0.2, pos.y + 0.3, pos.z), V(pos.x + 0.5, 0.45, pos.z - 0.1)], CORD_COLOR);
  }

  // Sends a plug back to where it lies when loose
  // in:  plug
  function toRest(plug) {
    plug.seat = null;
    if (plug.state !== 'rest') movePlug(plug, plug.rest, plug.rest.mids, 'rest');
  }

  // Aims the carried plug at the pointer: ray ∩ the carry plane, within reach of the cable
  // in:  event – PointerEvent
  function aim(event) {
    const ray = event && ctx.pointerRay(event);
    if (!ray?.intersectPlane(carryPlane, held.goal)) return;
    const { pos } = held.from;
    held.goal.sub(pos).setY(0).clampLength(0, REACH).add(pos).setY(CARRY_Y);
  }

  // Lets go of the carried plug; the mode goes back to idle after the current
  // click has been handled, so the same click cannot start something else
  function release() {
    held = null;
    targetMark?.remove();
    targetMark = null;
    setTimeout(() => !held && ctx.mode === 'cable' && ctx.setMode('idle'), 0);
  }

  // Click on a plug: a connected one comes out, a loose one goes into the hand
  // in:  plug, event – the click's PointerEvent
  function clickPlug(plug, event) {
    if (plug.state === 'moving' || refused()) return;
    if (plug.state === 'in') {
      ctx.audio?.play('cable');
      ctx.cables[plug.kind] = false;
      ctx.emit('buildChanged');
      return toRest(plug);
    }
    const target = targetOf(plug.kind);
    if (!target) return warn(TARGETS[plug.kind][2]);
    held = plug;
    plug.state = 'held';
    plug.goal.copy(plug.mesh.position).setY(CARRY_Y);
    aim(event);
    // the marker only shows the place and its tooltip: every click of the hand that
    // holds a plug is handled in onPointerUp, which also accepts a click next to it
    targetMark = addMark(target.mesh, target.local, target.normal, 'plug', { modes: ['cable'], tooltip: () => t('step.plugHere'), onClick: () => {} }, 1.7);
    ctx.setMode('cable');
    ctx.audio?.play('pickup');
  }

  // Snaps the carried plug into its socket and tidies the cable. A plug that
  // does not fit the part (parts.js knows why) stays in the hand.
  // in:  plug
  function plugIn(plug) {
    const problem = cableProblem(plug.kind, ctx.getBuild());
    if (problem) {
      ctx.ui?.toast(t(problem.key, problem.params), 'error');
      ctx.audio?.play('error');
      return;
    }
    const target = targetOf(plug.kind);
    release();
    if (!target) return toRest(plug);
    const pose = { pos: target.pos, quat: new THREE.Quaternion().setFromUnitVectors(UP, target.dir), dir: target.dir };
    plug.seat = target;
    movePlug(plug, pose, seatMids(plug, target), 'in').then(done => {
      if (!done) return;
      ctx.cables[plug.kind] = true;
      ctx.audio?.play('cable');
      ctx.ui?.toast(t('step.plugged', { name: t(`step.cable.${plug.kind}`) }), 'ok');
      ctx.emit('buildChanged');
    });
  }

  // The 24-pin cable runs over a long graphics card: when a card comes or
  // goes, the seated cable settles into its new route
  function reroute() {
    const plug = plugs.main;
    if (plug?.state !== 'in') return;
    const target = targetOf('main');
    movePlug(plug, { pos: target.pos, quat: plug.mesh.quaternion.clone(), dir: V() }, seatMids(plug, target), 'in');
  }

  // Puts the carried plug back (Esc, click elsewhere, power on)
  function dropHeld() {
    if (!held) return;
    const plug = held;
    release();
    ctx.audio?.play('drop');
    toRest(plug);
  }

  // The carried plug glides after the pointer and its cable hangs behind it
  // in:  dt – frame time in seconds
  function updateHeld(dt) {
    if (!held) return;
    const k = 1 - Math.exp(-16 * dt);
    held.mesh.position.lerp(held.goal, k);
    held.mesh.quaternion.slerp(UPRIGHT, k);
    const loose = looseMids(held);
    held.mids.forEach((m, i) => m.lerp(loose[i], k));
    drawCable(held);
  }

  // A plug sitting in a socket is not a child of that part (its cable ends
  // elsewhere), so it copies the scale the hover effect gives the part and
  // stays on the moving socket
  function updateSeated() {
    for (const plug of Object.values(plugs)) {
      const { seat, mesh } = plug;
      if (plug.state !== 'in' || mesh.scale.x === seat.mesh.scale.x) continue;
      mesh.scale.copy(seat.mesh.scale);
      mesh.position.copy(pointOn(seat.mesh, seat.local, true));
      drawCable(plug);
    }
  }

  // Takes a plug and its cable out of the scene
  // in:  kind
  function removePlug(kind) {
    const plug = plugs[kind];
    if (!plug) return;
    if (held === plug) release();
    stop(plug);
    plug.click.remove();
    dispose(plug.mesh);
    dispose(plug.cable);
    delete plugs[kind];
    ctx.cables[kind] = false;
  }

  // Cables that went into a part fall back when the part leaves
  // in:  slotId – id of the leaving slot
  function unplugFrom(slotId) {
    for (const plug of Object.values(plugs)) {
      if (TARGETS[plug.kind][0] !== slotId) continue;
      if (held === plug) release();
      ctx.cables[plug.kind] = false;
      toRest(plug);
    }
  }

  addWallPlug();

  // ============================================================
  // Pointer and keyboard of the hand that holds a plug or a tool
  // ============================================================
  window.addEventListener('pointermove', event => {
    lastMove = event;
    if (held) aim(event);
  });
  window.addEventListener('pointerdown', event => (pressed = { x: event.clientX, y: event.clientY, held, tool: inHand }));
  // A click (not a camera drag) that started with the thing already in the hand.
  // Plug: close to its socket plugs it in, anywhere else puts it back.
  // Tool: on a bare table top puts it back (markers get their click from core).
  window.addEventListener('pointerup', event => {
    if (!pressed || event.button !== 0 || Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) > CLICK_TRAVEL) return;
    const ray = ctx.pointerRay(event);
    if (!ray) return;
    if (held && pressed.held === held) {
      const target = targetOf(held.kind);
      if (target && ray.distanceToPoint(target.pos) < 0.25) plugIn(held);
      else dropHeld();
    } else if (inHand && pressed.tool === inHand && meetsTable(ray)) {
      putBack();
    }
  });
  window.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    dropHeld();
    putBack();
  });

  // ============================================================
  // Rules and build events
  // ============================================================
  ctx.guards.install.push((part, slot) => {
    if (slot.type === 'cpu' && !at('board')?.flags.leverOpen) return 'step.openLeverFirst';
    if (slot.type === 'cooler' && !at('cpu')?.flags.locked) return 'step.lockCpuFirst';
    return null;
  });
  ctx.guards.remove.push(slot => (slot.type === 'cpu' && slot.flags.locked ? 'step.unlockFirst' : null));
  ctx.guards.remove.push(slot => (owned.get(slot.id)?.screws ? `step.screwed.${slot.type}` : null));

  ctx.on('installed', slot => {
    const { mesh, flags, id } = slot;
    owned.set(id, { box: localBox(mesh), items: [], screws: 0 });
    addScrews(slot);
    if (slot.type === 'board' && mesh.userData.lever) addLever(slot);
    if (slot.type === 'gpu') reroute();
    if (slot.type === 'cpu') {
      flags.locked = false;
      flags.paste = false;
    }
    if (slot.type === 'cooler') squashPaste();
    if (slot.type === 'psu') {
      flags.switchOn = false;
      if (mesh.userData.switch) {
        mesh.userData.switch.rotation.x = mesh.userData.switchOff;
        own(id, ctx.clickables.add({ object: mesh.userData.switch, onClick: toggleSwitch, tooltip: switchTip }));
      }
      addPsuPlugs(slot);
    }
    refreshHints();
  });

  // Forgets everything attached to a slot whose part is leaving
  // in:  slot
  function forget(slot) {
    owned.get(slot.id)?.items.forEach(item => item.remove());
    owned.delete(slot.id);
    for (const extra of extras) {
      if (extra.parent !== slot.mesh) continue;
      stop(extra);
      dispose(extra);
      extras.delete(extra);
    }
  }

  // core sends 'buildChanged' itself after 'installed', 'removed' and 'reset'
  ctx.on('removed', slot => {
    forget(slot);
    unplugFrom(slot.id);
    if (slot.type === 'psu') Object.keys(PSU_REST).forEach(removePlug);
    if (slot.type === 'gpu') reroute();
    refreshHints();
  });

  // core has already sent 'removed' for every part; this clears what is left mid-step
  ctx.on('reset', () => {
    putBack();
    ctx.slots.forEach(forget);
    extras.forEach(dispose);
    extras.clear();
    Object.keys(PSU_REST).forEach(removePlug);
    unplugFrom('psu');
    refreshHints();
  });

  ctx.on('power', on => {
    if (!on) return;
    dropHeld();
    putBack();
  });

  ctx.on('update', (dt, time) => {
    updateAnims(dt);
    updateHeld(dt);
    updateTool(dt);
    updateSeated();
    updateMarks(time);
  });
}
