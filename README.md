# PC Builder 3D

Semester project, Počítačová grafika 2026/2027, KPI FEI TUKE. Author: Andrii Kolomiiets.

Build a working PC from parts in a 3D scene, check it and power it on.

## Run

```
pnpm install
pnpm dev        # http://localhost:5173
pnpm build      # static build into dist/
```

Three.js 0.186.1, Vite 8. Needs WebGL 2.

## Files

| File | Content | Course topics |
|---|---|---|
| `js/main.js` | scene, slots, drag and drop, check, power, UI, module hooks | Raycaster, OrbitControls, Timer |
| `js/parts.js` | part catalog, build check rules | |
| `js/models.js` | procedural models of desk, case, board and parts | geometries, parent-child, CanvasTexture |
| `js/lighting.js` | desk lamp, RGB lights, beacon, material and shadow switch | L08 lights and materials, L10 shadows |
| `js/views.js` | inspection camera inset | L11 multiple cameras, scissor, lil-gui |
| `js/interaction.js` | hover glow, curved install fly-in | L07 raycasting, L09 CatmullRomCurve3 |
| `js/environment.js` | floor, room, fog, OBJ keyboard and mouse, case lid, WASD | L05, L06, L09/L10 |
| `public/` | textures, OBJ/MTL models | |
