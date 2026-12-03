# PC Builder 3D

Semester project, Počítačová grafika 2026/2027, KPI FEI TUKE. Author: Andrii Kolomiiets.

Pick a level with a budget, buy PC parts on the tablet, unpack the delivery, assemble the computer by hand in a
3D scene, power it on and get a grade.

## Run

```
pnpm install
pnpm dev        # http://localhost:5173
pnpm build      # static build into dist/
```

Three.js 0.186.1, Vite 8. Needs WebGL 2. English and Slovak.

Docker (no Node needed, nginx serves the built site):

```
docker build -t pc-builder-3d .
docker run --rm -p 8080:80 pc-builder-3d      # http://localhost:8080
```

Level results and settings are kept in the browser's localStorage under keys starting with `pcb-`. **Reset
progress** in the start menu deletes the results (after a confirmation).

## How to play

1. **Start menu**: pick one of 5 levels. Each has a budget and shows your best grade and the best grade possible
   for that budget.
2. **Shop**: click the tablet on the white table. Filter and sort the parts (by price too), put them into the
   cart and order. Parts that do not fit (laptop memory, wrong socket, wrong plug) can be bought, but will not
   go in. A part lying on the table can be given back for its full price under **Returns** in the shop.
3. Click the delivery box to unpack it. Click a part to pick it up, click a green slot to put it in (Esc puts it
   back). A red slot means the part does not fit.
4. Pick up the **screwdriver** or the **thermal paste** from the desk and click the glowing rings: board screws,
   paste, cooler, SSD, GPU and PSU screws. The CPU socket lever is clicked by hand. A screwed part stays in the
   case until its screws are taken out again with the screwdriver.
5. Click a cable plug and then the glowing port: 24-pin, CPU 8-pin, GPU power, mains cable. Flip the switch on
   the power supply.
6. Press the **power button** on the case. A PC with a fault does not start and lists what is wrong. A working
   PC boots, the monitor shows its system information, and the build is graded (0–100, letter grade).

The gear in the top right corner holds language, sound, scene settings, tasks, About, **Restart level** and
**Give up**. The task list, the controls legend and the inspection camera can be hidden; they come back from
the chips in the bottom left corner.

Camera: left drag rotates, right drag pans, wheel zooms, W A S D or a drag with the wheel held moves the view.

## Files

| File | Content | Course topics |
|---|---|---|
| `js/main.js` | scene, slots, levels and budget, order → box → unpack, carry, install, power, grade, module context | Raycaster, OrbitControls, Timer |
| `js/parts.js` | part catalog (54 parts), fit rules, build check, shop filters, grading | |
| `js/levels.js` | the 5 levels and the search for the best possible build of a budget | |
| `js/models.js` | procedural models and canvas textures of desk, case, parts, tablet, wall outlet; OBJ/MTL tools | geometries, parent-child, CanvasTexture, OBJLoader + MTLLoader |
| `js/thumbs.js` | part pictures for the shop, rendered off screen | second renderer, render to image |
| `js/screen.js` | what the monitor shows: no signal, POST, start-up screen, system information with FPS and grade | CanvasTexture, 2D canvas |
| `js/steps.js` | manual steps: tools, screws, socket lever, paste, cables, PSU switch, wall outlet | parent-child pivots, CatmullRomCurve3, TubeGeometry, ShaderMaterial |
| `js/interaction.js` | hover glow, curved flight of parts | L07 raycasting, L09 curves |
| `js/lighting.js` | ceiling spotlight, pendant bulb, material model and shadow map switch | L08 lights and materials, L10 shadows |
| `js/environment.js` | room, furniture, textures, fog, sky | L05 textures and sky, L09/L10 fog |
| `js/camera.js` | orbit camera, keyboard and wheel-drag movement | L06 keyboard and delta time |
| `js/views.js` | inspection camera inset | L11 multiple cameras, scissor, lil-gui |
| `js/ui.js` | start menu, gear menu, shop, tasks, check and grade windows, controls legend | |
| `js/audio.js` | synthesized sounds (Web Audio) | |
| `js/i18n.js` | English / Slovak texts | |
| `public/` | textures, OBJ/MTL models of the tools | |

## Documentation

The Slovak hand-in guides are in `docs/`: `Pouzivatelska_prirucka.pdf` (user guide) and
`Systemova_prirucka.pdf` (system guide), built from the `.tex` files next to them (shared preamble and title
page in `docs/spolocne.tex`, screenshots in `docs/img/`). Rebuild one with TeX Live (lualatex + latexmk),
run in `docs/`; build files go to `work/tex/`:

```sh
latexmk -jobname=Pouzivatelska_prirucka pouzivatelska-prirucka.tex
latexmk -jobname=Systemova_prirucka systemova-prirucka.tex
```
