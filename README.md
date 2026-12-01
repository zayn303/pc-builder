# PC Builder 3D

Semester project, Počítačová grafika 2026/2027, KPI FEI TUKE. Author: Andrii Kolomiiets.

Buy PC parts in a shop, unpack the delivery, assemble the computer by hand in a 3D scene, power it on and get a grade.

## Run

```
pnpm install
pnpm dev        # http://localhost:5173
pnpm build      # static build into dist/
```

Three.js 0.186.1, Vite 8. Needs WebGL 2. English and Slovak.

## How to play

1. **Shop**: put parts into the cart and order. A box lands on the side table.
2. Click the box to unpack it. Click a part to pick it up, click a green slot to put it in (Esc puts it back).
3. Do the manual steps by clicking the glowing rings: board screws, CPU socket lever, thermal paste, cooler, SSD, GPU and PSU screws.
4. Click a cable plug and then the glowing port: 24-pin, CPU 8-pin, GPU power, mains cable. Flip the switch on the power supply.
5. **Check** lists what is wrong. **Power** boots the PC and grades the build (0–100, A+ to F).

Camera: left drag rotates, right drag pans, wheel zooms, W A S D moves the view. `C` switches to the free camera
(hold the right mouse button to look, W A S D fly, Q / E down / up). `H` hides the controls legend.

## Files

| File | Content | Course topics |
|---|---|---|
| `js/main.js` | scene, slots, order → box → unpack, carry, install, check, power, grade, module context | Raycaster, OrbitControls, Timer |
| `js/parts.js` | part catalog (49 parts), build check rules, grading | |
| `js/models.js` | procedural models and canvas textures of desk, case and parts; OBJ/MTL tools | geometries, parent-child, CanvasTexture, OBJLoader + MTLLoader |
| `js/steps.js` | manual steps: screws, socket lever, paste, cables, PSU switch | parent-child pivots, CatmullRomCurve3, TubeGeometry |
| `js/interaction.js` | hover glow, curved flight of parts | L07 raycasting, L09 curves |
| `js/lighting.js` | ceiling spotlight, room bulb, material model and shadow map switch | L08 lights and materials, L10 shadows |
| `js/environment.js` | room, floor, textures, fog, sky | L05 textures and sky, L09/L10 fog |
| `js/camera.js` | orbit and free-fly camera, keyboard movement | L06 keyboard and delta time |
| `js/views.js` | inspection camera inset | L11 multiple cameras, scissor, lil-gui |
| `js/ui.js` | floating windows, dock, shop, tasks, check and grade windows, controls legend | |
| `js/audio.js` | synthesized sounds (Web Audio) | |
| `js/i18n.js` | English / Slovak texts | |
| `public/` | textures, OBJ/MTL models of the tools | |
