/*
 * PC Builder 3D – steps.js
 * Manual assembly steps, each one a click with an animation and a
 * sound: screws, CPU socket lever, thermal paste, power cables drawn
 * as CatmullRomCurve3 tubes, the mains plug and the PSU rocker switch.
 * Author:  Andrii Kolomiiets
 * Version: 3.0, 2026-12-01
 */
import * as THREE from 'three';
import { addMessages, t } from './i18n.js';
import { loadTools, makeCable, makePaste, makePlug, makePowerStrip, makeScrew } from './models.js';

addMessages({
  en: {
    'step.screwIn': 'Screw in',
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
const UPRIGHT = new THREE.Quaternion();
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const smooth = k => k * k * (3 - 2 * k);                            // ease in and out
const overshoot = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; // ease out, a little past the end
const bounce = k => (k < 0.7 ? (k / 0.7) ** 2 : 1 - 0.08 * Math.sin((Math.PI * (k - 0.7)) / 0.3)); // hit the end, spring back once

const MARK_COLOR = 0xffc83d;
const FLOOR_Y = 0.09;     // a hanging cable does not sink below this height
const CARRY_Y = 1.6;      // height of the plane a carried plug moves in
const REACH = 5.5;        // how far a plug can be pulled from its source
const LEAD = 0.18;        // straight bit of cable at a port and behind a plug
const SCREW_START = 0.1;  // a new screw starts this far above its seat
const SCREW_TURNS = 3;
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

// Bounding box of an object in its own coordinates
// in:  obj – Object3D
// out: Box3
function localBox(obj) {
  obj.updateWorldMatrix(true, true);
  return new THREE.Box3().setFromObject(obj).applyMatrix4(obj.matrixWorld.clone().invert());
}

// Outward direction of the bounding-box face closest to a point of a part
// in:  mesh – part root, local – Vector3 in the part's coordinates
// out: unit Vector3 in world coordinates
function faceNormal(mesh, local) {
  const box = localBox(mesh);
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
  return normal.transformDirection(mesh.matrixWorld);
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
  const owned = new Map();  // id of every slot with a part in place -> [{ remove() }] its markers and clickables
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
    owned.get(id).push(item);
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
  // Markers: pulsing rings that show where to click next
  // ============================================================
  const ringGeo = new THREE.RingGeometry(0.055, 0.075, 32);
  const discGeo = new THREE.CircleGeometry(0.055, 24);
  const ringMat = new THREE.MeshBasicMaterial({ color: MARK_COLOR, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const discMat = ringMat.clone();
  const stepMarks = new THREE.Group();   // screws, lever, paste: shown while idle
  const targetMarks = new THREE.Group(); // socket for the plug in the hand
  scene.add(stepMarks, targetMarks);

  // in:  pos – Vector3 world, normal – unit Vector3 the ring faces,
  //      opts – clickable options (onClick, tooltip, modes), parent – marker group, size – scale
  // out: { remove() }
  function addMark(pos, normal, opts, parent = stepMarks, size = 1) {
    const mesh = new THREE.Mesh(ringGeo, ringMat);
    mesh.add(new THREE.Mesh(discGeo, discMat));
    mesh.position.copy(pos).addScaledVector(normal, 0.012);
    mesh.quaternion.setFromUnitVectors(V(0, 0, 1), normal);
    mesh.scale.setScalar(size);
    parent.add(mesh);
    const click = ctx.clickables.add({ object: mesh, enabled: () => !ctx.game.powered, ...opts });
    return {
      remove() {
        if (!mesh.parent) return;
        mesh.removeFromParent();
        click.remove();
      },
    };
  }

  // in:  time – seconds since start
  function updateMarks(time) {
    const off = ctx.game.powered || ctx.mode === 'carry';
    stepMarks.visible = !off && ctx.mode !== 'cable';
    targetMarks.visible = !off;
    const pulse = 0.5 + 0.5 * Math.sin(time * 6);
    ringMat.opacity = 0.45 + 0.5 * pulse;
    discMat.opacity = 0.1 + 0.2 * pulse;
  }

  // ============================================================
  // Tools: screwdriver and paste syringe lying left of the case.
  // Each tool has its own queue, so two clicks never fight over it.
  // ============================================================
  const tools = {
    screwdriver: { mesh: null, home: null, queue: Promise.resolve(), waiting: 0 },
    paste: { mesh: null, home: null, queue: Promise.resolve(), waiting: 0 },
  };

  // Lays a loaded tool on its side on the desk and remembers the pose
  // in:  tool – entry of tools, mesh – Object3D (tip at the origin, pointing −y),
  //      x, z – place of the tip on the desk, yaw – turn around y in radians
  function layDown(tool, mesh, x, z, yaw) {
    mesh.quaternion.setFromAxisAngle(UP, yaw).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2));
    mesh.position.set(x, 0, z);
    scene.add(mesh);
    mesh.position.y = -new THREE.Box3().setFromObject(mesh).min.y;
    tool.mesh = mesh;
    tool.home = { pos: mesh.position.clone(), quat: mesh.quaternion.clone() };
  }

  loadTools().then(({ screwdriver, pasteTube }) => {
    layDown(tools.screwdriver, screwdriver, -2.4, 0.9, 0.25);
    layDown(tools.paste, pasteTube, -3, 1.2, -0.3);
  });

  // Flies a tool along a CatmullRomCurve3: up, across, then down onto the spot
  // in:  tool – entry of tools, pos – Vector3 world for the tip, quat – final rotation
  // out: Promise resolved on arrival (at once while the model is not loaded)
  function flyTool(tool, pos, quat) {
    const { mesh } = tool;
    if (!mesh) return Promise.resolve();
    const from = mesh.position.clone();
    const turnFrom = mesh.quaternion.clone();
    const peak = from.clone().lerp(pos, 0.5).setY(Math.max(from.y, pos.y) + 0.7);
    const curve = new THREE.CatmullRomCurve3([from, peak, pos.clone().setY(pos.y + 0.3), pos.clone()]);
    const duration = THREE.MathUtils.clamp(from.distanceTo(pos) * 0.14, 0.3, 0.65);
    return animate(duration, k => {
      const e = smooth(k);
      curve.getPointAt(e, mesh.position);
      mesh.quaternion.slerpQuaternions(turnFrom, quat, e);
    }, mesh);
  }

  // Queues a job for a tool; the tool flies home when nothing else waits for it
  // (a job that comes during that flight takes the tool over from where it is)
  // in:  tool – entry of tools, job(tool) – async function doing the work
  function useTool(tool, job) {
    tool.waiting++;
    tool.queue = tool.queue
      .then(async () => {
        await job(tool);
        if (--tool.waiting === 0 && tool.home) flyTool(tool, tool.home.pos, tool.home.quat);
      })
      .catch(error => console.error(error));
  }

  // ============================================================
  // Screws
  // ============================================================
  // Puts a marker on every screw hole of a part that has just been placed
  // in:  slot
  function addScrews(slot) {
    const holes = slot.mesh.userData.screws ?? [];
    if (!holes.length) return;
    slot.flags.screws = 0;
    slot.flags.screwsNeeded = holes.length;
    for (const hole of holes) {
      const mark = addMark(slot.mesh.localToWorld(hole.clone()), UP, {
        tooltip: () => t('step.screwIn'),
        onClick: () => {
          if (refused()) return;
          mark.remove();
          driveScrew(slot, hole);
        },
      });
      own(slot.id, mark);
    }
  }

  // The screwdriver comes, a screw appears above the hole and turns down into it
  // in:  slot, hole – Vector3 in the part's coordinates (all holes face up)
  function driveScrew(slot, hole) {
    const visit = owned.get(slot.id);
    useTool(tools.screwdriver, async tool => {
      if (owned.get(slot.id) !== visit) return; // the part was taken out meanwhile
      const screw = makeScrew();
      const head = V(0, localBox(screw).max.y, 0);
      const seat = hole.y + screw.userData.head - head.y; // the shaft sinks in, the head rests on the surface
      screw.position.copy(hole).setY(seat + SCREW_START);
      slot.mesh.add(screw);
      extras.add(screw);

      // keeps the screwdriver's tip on the turning screw head
      const hold = () => {
        if (!tool.mesh || !screw.parent) return;
        screw.updateWorldMatrix(true, false);
        tool.mesh.position.copy(head).applyMatrix4(screw.matrixWorld);
        screw.getWorldQuaternion(tool.mesh.quaternion);
      };
      screw.updateWorldMatrix(true, false);
      await flyTool(tool, head.clone().applyMatrix4(screw.matrixWorld), UPRIGHT);
      ctx.audio?.play('screw');
      await animate(0.6, k => {
        screw.position.y = seat + SCREW_START * (1 - k);
        screw.rotation.y = -k * SCREW_TURNS * Math.PI * 2;
        hold();
      });
      if (owned.get(slot.id) !== visit) return;
      slot.flags.screws++;
      ctx.emit('buildChanged');
    });
  }

  // ============================================================
  // CPU socket lever and thermal paste
  // ============================================================
  const hints = { lever: null, paste: null }; // markers that come and go with the build state
  let pasting = null;                         // owned list of the CPU the syringe is working on

  // Shows the lever marker when the lever is the next thing to move and
  // the paste marker once the CPU is locked and still bare
  function refreshHints() {
    hints.lever?.remove();
    hints.paste?.remove();
    hints.lever = hints.paste = null;
    const board = at('board');
    const cpu = at('cpu');
    if (board?.mesh.userData.lever && !at('cooler') && !!cpu === board.flags.leverOpen) {
      const box = new THREE.Box3().setFromObject(board.mesh.userData.lever);
      hints.lever = addMark(box.getCenter(V()).setY(box.max.y), UP, { tooltip: leverTip, onClick: toggleLever });
    }
    if (cpu?.flags.locked && !cpu.flags.paste && pasting !== owned.get('cpu') && !at('cooler')) {
      const box = new THREE.Box3().setFromObject(cpu.mesh);
      hints.paste = addMark(box.getCenter(V()).setY(box.max.y), UP, { tooltip: () => t('step.applyPaste'), onClick: () => applyPaste(cpu) });
    }
  }

  const leverTip = () => t(slotById('board').flags.leverOpen ? 'step.leverLock' : 'step.leverOpen');

  // Makes the thin lever of a freshly placed board clickable. A pad around the
  // arm is not drawn (material.visible) but the raycaster still hits it; as a
  // child of the lever it swings with it.
  // in:  slot – the board slot
  function addLever(slot) {
    const { lever, leverClosed } = slot.mesh.userData;
    slot.flags.leverOpen = false;
    lever.rotation.x = leverClosed;
    const box = localBox(lever).expandByScalar(0.04);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(...box.getSize(V()).toArray()), new THREE.MeshBasicMaterial({ visible: false }));
    box.getCenter(pad.position);
    lever.add(pad);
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

  // The syringe comes and a blob of paste grows on the CPU lid
  // in:  slot – the CPU slot
  function applyPaste(slot) {
    if (refused()) return;
    const { mesh } = slot;
    const visit = (pasting = owned.get(slot.id));
    refreshHints();
    useTool(tools.paste, async tool => {
      if (owned.get(slot.id) !== visit) return;
      const lid = localBox(mesh);
      const blob = makePaste();
      const height = localBox(blob).max.y;
      blob.position.copy(lid.getCenter(V())).setY(lid.max.y);
      blob.scale.setScalar(0.01);
      mesh.add(blob);
      extras.add(blob);

      const spot = mesh.localToWorld(blob.position.clone());
      await flyTool(tool, spot.clone().setY(spot.y + 0.02), UPRIGHT);
      ctx.audio?.play('paste');
      await animate(0.5, k => {
        blob.scale.setScalar(Math.max(0.01, k));
        tool.mesh?.position.setY(spot.y + 0.02 + height * k);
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
  // Cables: each one is a tube along a CatmullRomCurve3 through
  // [source port, lead, 3 way-points, lead, back of the plug].
  // The way-points sag freely while the plug is carried and move
  // to a tidy route when it is plugged in or put down.
  // ============================================================
  const cableGroup = new THREE.Group();
  scene.add(cableGroup);

  // power strip on the desk right of the case, its own lead runs off the back of the desk
  const strip = makePowerStrip();
  strip.position.set(2.3, 0, 4.05);
  cableGroup.add(strip);
  strip.updateMatrixWorld();
  const stripBox = new THREE.Box3().setFromObject(strip);
  cableGroup.add(makeCable([V(2.3, 0.2, stripBox.min.z), V(2.3, 0.12, stripBox.min.z - 0.4), V(2.45, 0.04, 0.5), V(2.9, 0.04, -3), V(3, 0.04, -4.4), V(3, -0.5, -4.62), V(3, -3, -4.6)], CORD_COLOR));

  const plugs = {};      // kind -> { kind, mesh, back, cable, from, rest, mids, state, goal, click }
  const carryPlane = new THREE.Plane(UP, -CARRY_Y);
  let held = null;       // plug in the hand
  let targetMark = null; // marker on the socket it goes into
  let pressed = null;    // { x, y, held } of the last pointer press

  // Where the cable of a plug leaves the plug: the top of its back
  // in:  plug
  // out: { top: Vector3 world, dir: unit Vector3 pointing out of the plug's back }
  function plugBack({ mesh, back }) {
    const dir = UP.clone().applyQuaternion(mesh.quaternion);
    return { top: mesh.position.clone().addScaledVector(dir, back), dir };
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

  // Rebuilds the tube of a cable from the plug's pose and way-points:
  // same mesh, new geometry, the old one is disposed
  // in:  plug
  function drawCable(plug) {
    const { top, dir } = plugBack(plug);
    const { pos, dir: out } = plug.from;
    const points = [pos, pos.clone().addScaledVector(out, LEAD), ...plug.mids, top.clone().addScaledVector(dir, LEAD), top];
    const { tubularSegments, radius, radialSegments } = plug.cable.geometry.parameters;
    plug.cable.geometry.dispose();
    plug.cable.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), tubularSegments, radius, radialSegments);
  }

  // Socket a plug goes into
  // in:  kind – 'main' | 'cpu' | 'gpu' | 'wall'
  // out: { pos: Vector3 world, dir: unit Vector3 out of the socket } or null when the part is missing
  function targetOf(kind) {
    const [slotId, port] = TARGETS[kind];
    const slot = at(slotId);
    const local = slot?.mesh.userData.ports?.[port];
    if (!local) return null;
    return { pos: slot.mesh.localToWorld(local.clone()), dir: slotId === 'board' ? UP.clone() : faceNormal(slot.mesh, local) };
  }

  // Tidy route of a plugged-in cable (based on where real builders run them)
  // in:  plug, target – from targetOf()
  // out: [Vector3 × 3]
  function seatMids(plug, target) {
    const { pos: a } = plug.from;
    const b = target.pos;
    const gpu = at('gpu');
    const gpuBox = gpu && new THREE.Box3().setFromObject(gpu.mesh);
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
    const { position, quaternion } = plug.mesh;
    const from = position.clone();
    const turnFrom = quaternion.clone();
    const midsFrom = plug.mids.map(m => m.clone());
    plug.state = 'moving';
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
    const plug = { kind, mesh, back, from, rest, state: 'rest', goal: V() };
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
    for (const [kind, { spot, via }] of Object.entries(PSU_REST)) {
      const local = mesh.userData.ports?.[kind];
      if (!local) continue;
      const from = { pos: mesh.localToWorld(local.clone()), dir: faceNormal(mesh, local) };
      addPlug(kind, from, mesh.localToWorld(V(...spot)).toArray(), via.map(p => mesh.localToWorld(V(...p))));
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
    targetMark = addMark(target.pos, target.dir, { modes: ['cable'], tooltip: () => t('step.plugHere'), onClick: () => plugIn(plug) }, targetMarks, 1.7);
    ctx.setMode('cable');
    ctx.audio?.play('pickup');
  }

  // Snaps the carried plug into its socket and tidies the cable
  // in:  plug
  function plugIn(plug) {
    if (held !== plug) return;
    const target = targetOf(plug.kind);
    release();
    if (!target) return toRest(plug);
    const pose = { pos: target.pos, quat: new THREE.Quaternion().setFromUnitVectors(UP, target.dir), dir: target.dir };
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
    const { position, quaternion } = plug.mesh;
    movePlug(plug, { pos: position.clone(), quat: quaternion.clone(), dir: V() }, seatMids(plug, targetOf('main')), 'in');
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

  window.addEventListener('pointermove', event => held && aim(event));
  window.addEventListener('pointerdown', event => (pressed = { x: event.clientX, y: event.clientY, held }));
  // a click (not a camera drag) that started with the plug in the hand:
  // close to the socket plugs it in, anywhere else puts it back
  window.addEventListener('pointerup', event => {
    if (!held || pressed?.held !== held || Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) > 5) return;
    const ray = ctx.pointerRay(event);
    if (!ray) return;
    const target = targetOf(held.kind);
    if (target && ray.distanceToPoint(target.pos) < 0.25) plugIn(held);
    else dropHeld();
  });
  window.addEventListener('keydown', event => event.key === 'Escape' && dropHeld());

  // ============================================================
  // Rules and build events
  // ============================================================
  ctx.guards.install.push((part, slot) => {
    if (slot.type === 'cpu' && !at('board')?.flags.leverOpen) return 'step.openLeverFirst';
    if (slot.type === 'cooler' && !at('cpu')?.flags.locked) return 'step.lockCpuFirst';
    return null;
  });
  ctx.guards.remove.push(slot => (slot.type === 'cpu' && slot.flags.locked ? 'step.unlockFirst' : null));

  ctx.on('installed', slot => {
    const { mesh, flags, id } = slot;
    owned.set(id, []);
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
    owned.get(slot.id)?.forEach(item => item.remove());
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
    ctx.slots.forEach(forget);
    extras.forEach(dispose);
    extras.clear();
    Object.keys(PSU_REST).forEach(removePlug);
    unplugFrom('psu');
    refreshHints();
  });

  ctx.on('power', on => on && dropHeld());

  ctx.on('update', (dt, time) => {
    updateAnims(dt);
    updateHeld(dt);
    updateMarks(time);
  });
}
