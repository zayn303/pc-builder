/*
 * PC Builder 3D – screen.js
 * What the monitor shows, painted with the 2D canvas API onto the canvas
 * of the monitor model: "No signal" while the PC is off; after power-on
 * the self-test (POST) of the board with the parts it found, a start-up
 * screen and then a system information dashboard with a tile per part,
 * the estimated FPS in new games and the grade of the build. A PC without
 * a drive stops at "No boot device". The stages are timed by the game
 * time of the update event, so switching the PC off ends them at once.
 * Author:  Andrii Kolomiiets
 * Version: 3.3, 2026-12-01
 */
import { addMessages, t, getLang, onLangChange } from './i18n.js';
import { PLAYABLE_FPS, TOP_FPS, fullName, gameFps, memoryState, powerNeed, sizeText } from './parts.js';

// ============================================================
// Texts (the tile labels and the cooler kinds are texts of parts.js)
// ============================================================
addMessages({
  en: {
    'screen.noSignal': 'No signal',
    'screen.post.title': 'POST · power-on self-test',
    'screen.post.board': '{board} · socket {socket} · {chipset} chipset',
    'screen.post.cpu': 'Processor',
    'screen.post.memory': 'Memory',
    'screen.post.storage': 'Storage',
    'screen.post.graphics': 'Graphics',
    'screen.post.none': 'none',
    'screen.post.test': 'Memory test',
    'screen.post.tested': '{done} MB of {all} MB',
    'screen.post.ok': 'All tests passed. Starting the system from {drive} …',
    'screen.post.noBoot': 'No boot device found.',
    'screen.post.noBootHint': 'Turn the PC off, install a storage drive and start it again.',
    'screen.cores': '{cores} cores / {threads} threads',
    'screen.channel.single': 'single channel',
    'screen.channel.dual': 'dual channel',
    'screen.channel.uneven': 'dual channel, uneven',
    'screen.igpu': 'Integrated graphics',
    'screen.igpu.of': 'of the {cpu} processor',
    'screen.logo': 'Starting the system',
    'screen.title': 'System information',
    'screen.perf': 'Performance index: {perf} of 100',
    'screen.gpu.vram': '{vram} GB video memory',
    'screen.gpu.none': 'No graphics card installed',
    'screen.psu.load': 'Estimated load: {draw} W of {watts} W ({pct} %)',
    'screen.cool.heat': 'Heat {watts} W · cooler handles {tdp} W',
    'screen.cool.noPaste': 'No thermal paste: the processor overheats',
    'screen.fps.title': 'Estimated FPS in new games',
    'screen.fps.none': 'New games do not run without a graphics card.',
    'screen.grade.title': 'Build grade',
    'screen.grade.wait': 'Grading the build …',
    'screen.grade.best': 'Best possible on this level',
  },
  sk: {
    'screen.noSignal': 'Žiadny signál',
    'screen.post.title': 'POST · test po zapnutí počítača',
    'screen.post.board': '{board} · pätica {socket} · čipová sada {chipset}',
    'screen.post.cpu': 'Procesor',
    'screen.post.memory': 'Pamäť',
    'screen.post.storage': 'Úložisko',
    'screen.post.graphics': 'Grafika',
    'screen.post.none': 'žiadne',
    'screen.post.test': 'Test pamäte',
    'screen.post.tested': '{done} MB z {all} MB',
    'screen.post.ok': 'Všetky testy prebehli v poriadku. Systém sa spúšťa z disku {drive} …',
    'screen.post.noBoot': 'Nenašlo sa zavádzacie zariadenie.',
    'screen.post.noBootHint': 'Vypnite počítač, vložte úložisko a zapnite ho znova.',
    'screen.cores': '{cores} jadier / {threads} vlákien',
    'screen.channel.single': 'jednokanálový režim',
    'screen.channel.dual': 'dvojkanálový režim',
    'screen.channel.uneven': 'dvojkanálový režim, nerovnomerný',
    'screen.igpu': 'Integrovaná grafika',
    'screen.igpu.of': 'procesora {cpu}',
    'screen.logo': 'Systém sa spúšťa',
    'screen.title': 'Informácie o systéme',
    'screen.perf': 'Index výkonu: {perf} zo 100',
    'screen.gpu.vram': '{vram} GB grafickej pamäte',
    'screen.gpu.none': 'Bez grafickej karty',
    'screen.psu.load': 'Odhadovaná záťaž: {draw} W z {watts} W ({pct} %)',
    'screen.cool.heat': 'Teplo {watts} W · chladič zvládne {tdp} W',
    'screen.cool.noPaste': 'Bez teplovodivej pasty: procesor sa prehrieva',
    'screen.fps.title': 'Odhad FPS v nových hrách',
    'screen.fps.none': 'Bez grafickej karty nové hry nepôjdu.',
    'screen.grade.title': 'Hodnotenie zostavy',
    'screen.grade.wait': 'Zostava sa hodnotí …',
    'screen.grade.best': 'Maximum tejto úrovne',
  },
});

// ============================================================
// Layout, timing and colours
// ============================================================
const W = 1920, H = 1080;     // layout units of every screen; the canvas may have more pixels
const STAGE_TIME = { post: 2.2, logo: 1.1, dash: 0.7 }; // seconds of the self-test, of the start-up screen and of the dashboard's fade-in
const FRAME_RATE = 12;        // repaints per second while a stage is animated
const POST_STEP = 0.11;       // seconds between two lines of the self-test
const TEST_TIME = [1.0, 1.85]; // the memory test runs between these seconds of the self-test
const SANS = '"Segoe UI", system-ui, sans-serif';
const MONO = 'Consolas, "Courier New", monospace';
const INK = {
  bg: '#0a0e14', panel: '#131a24', edge: '#232d3b', text: '#eef2f7', muted: '#8d9aad',
  accent: '#38bdf8', ok: '#4ade80', warn: '#fbbf24', bad: '#f87171',
};
const GRADE_INK = { A: INK.ok, B: INK.accent, C: INK.warn, D: '#fb923c', F: INK.bad }; // by the first letter of the grade
const RAM_SLOTS = ['A1', 'A2', 'B1', 'B2'];
const CHANNEL_KEY = { single: 'single', same: 'single', slots: 'dual', dual: 'dual', three: 'uneven' }; // by memoryState().mode
const RES_LABEL = { '1080p': '1080p', '1440p': '1440p', '4k': '4K' };
const PAD = 36;               // dashboard: margin of the screen
const GAP = 20;               // ... between two tiles
const TOP = 116;              // ... y where the tiles start, under the title line
const TILE_W = 570;           // ... a part tile (two columns of three)
const TILE_H = (H - TOP - PAD - 2 * GAP) / 3;
const SIDE_X = PAD + 2 * (TILE_W + GAP); // ... the right column: FPS above the grade
const SIDE_W = W - PAD - SIDE_X;
const FPS_H = 500;

// ============================================================
// Drawing helpers
// ============================================================
// A number written the way the current language does it. in: value, digits – decimals shown; out: string
const num = (value, digits = 0) => value.toLocaleString(getLang(), { minimumFractionDigits: digits, maximumFractionDigits: digits });

// Text with a capital first letter. in: text – out: string
const capital = text => text[0].toLocaleUpperCase(getLang()) + text.slice(1);

// Slow-down curve of the dashboard's fade-in. in: k – 0..1; out: 0..1
const ease = k => 1 - (1 - k) ** 3;

// One line of text with its vertical middle at y. A line wider than maxWidth gets
// a smaller font (down to 60 %) and is squeezed after that.
// in:  g – 2D context, text, x, y, size – px, opts – { color, weight, align, font, maxWidth }
// out: width the text takes
function print(g, text, x, y, size, { color = INK.text, weight = 400, align = 'left', font = SANS, maxWidth } = {}) {
  g.font = `${weight} ${size}px ${font}`;
  const wide = g.measureText(text).width;
  if (wide > maxWidth) g.font = `${weight} ${Math.max(size * 0.6, (size * maxWidth) / wide)}px ${font}`;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(text, x, y, maxWidth);
  return Math.min(g.measureText(text).width, maxWidth ?? Infinity);
}

// Text broken into centred lines no wider than maxWidth, the block centred on (x, y).
// in:  g, text, x, y, size – px, maxWidth, color
function printWrapped(g, text, x, y, size, maxWidth, color) {
  g.font = `400 ${size}px ${SANS}`;
  const lines = [''];
  for (const word of text.split(' ')) {
    const longer = `${lines.at(-1)} ${word}`.trim();
    if (g.measureText(longer).width > maxWidth && lines.at(-1)) lines.push(word);
    else lines[lines.length - 1] = longer;
  }
  lines.forEach((line, i) => print(g, line, x, y + (i - (lines.length - 1) / 2) * size * 1.35, size, { color, align: 'center' }));
}

// Filled rectangle with round corners. in: g, x, y, w, h, r – corner radius, color
function block(g, x, y, w, h, r, color) {
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}

// Horizontal bar: a track with the filled share and an optional tick.
// in:  g, x, y, w, h, share – 0..1 filled, color, tick – 0..1 where a mark stands (optional)
function bar(g, x, y, w, h, share, color, tick) {
  block(g, x, y, w, h, h / 2, INK.edge);
  if (share > 0) block(g, x, y, Math.max(h, w * Math.min(1, share)), h, h / 2, color);
  if (tick !== undefined) block(g, x + w * tick - 2, y - 6, 4, h + 12, 2, INK.text);
}

// Simple line icons, each drawn in a 24 × 24 box. in: g – 2D context with stroke and fill set
const ICONS = {
  info(g) {
    g.arc(12, 12, 9.5, 0, Math.PI * 2);
    g.moveTo(12, 11);
    g.lineTo(12, 17);
    g.moveTo(12, 7.2);
    g.lineTo(12, 7.6);
  },
  cpu(g) {
    g.roundRect(5, 5, 14, 14, 2);
    g.rect(9.5, 9.5, 5, 5);
    for (const i of [8.5, 12, 15.5]) for (const [a, b] of [[1.5, 5], [19, 22.5]]) {
      g.moveTo(i, a);
      g.lineTo(i, b);
      g.moveTo(a, i);
      g.lineTo(b, i);
    }
  },
  gpu(g) {
    g.roundRect(4, 6.5, 18.5, 11, 2);
    for (const x of [9.5, 17]) {
      g.moveTo(x + 2.8, 12);
      g.arc(x, 12, 2.8, 0, Math.PI * 2);
    }
    g.moveTo(1.5, 4);
    g.lineTo(1.5, 21);
  },
  ram(g) {
    g.roundRect(1.5, 6.5, 21, 9, 1);
    for (const x of [4.5, 10.3, 16]) g.rect(x, 9.2, 3.5, 3.6);
    for (let x = 4; x <= 20; x += 3.2) {
      g.moveTo(x, 15.5);
      g.lineTo(x, 19);
    }
  },
  ssd(g) {
    g.roundRect(2, 7, 20, 10, 2);
    g.moveTo(5.5, 12);
    g.lineTo(13, 12);
    g.moveTo(18.3, 12);
    g.arc(17.5, 12, 0.8, 0, Math.PI * 2);
  },
  psu(g) { // lightning bolt
    g.moveTo(13.5, 1.5);
    g.lineTo(4.5, 13.5);
    g.lineTo(11, 13.5);
    g.lineTo(10, 22.5);
    g.lineTo(19.5, 10);
    g.lineTo(13, 10);
    g.closePath();
  },
  cooler(g) { // fan
    g.arc(12, 12, 10, 0, Math.PI * 2);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      g.moveTo(12 + 2 * Math.cos(a), 12 + 2 * Math.sin(a));
      g.quadraticCurveTo(12 + 8 * Math.cos(a + 0.9), 12 + 8 * Math.sin(a + 0.9), 12 + 7 * Math.cos(a + 1.5), 12 + 7 * Math.sin(a + 1.5));
    }
  },
  fps(g) { // gauge
    g.arc(12, 15, 10, Math.PI, 0);
    g.moveTo(12, 15);
    g.lineTo(17, 8.5);
    g.moveTo(2, 19.5);
    g.lineTo(22, 19.5);
  },
  grade(g) { // medal on a ribbon
    g.arc(12, 9, 6.5, 0, Math.PI * 2);
    g.moveTo(8, 14.5);
    g.lineTo(6, 22.5);
    g.lineTo(12, 19.5);
    g.lineTo(18, 22.5);
    g.lineTo(16, 14.5);
  },
};

// Draws one of ICONS. in: g, name – key of ICONS, x, y – top left, size – px, color
function icon(g, name, x, y, size, color) {
  g.save();
  g.translate(x, y);
  g.scale(size / 24, size / 24);
  g.strokeStyle = color;
  g.lineWidth = 1.9;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  ICONS[name](g);
  g.stroke();
  g.restore();
}

// ============================================================
// The build as the screens need it
// ============================================================
// in:  build – see ctx.getBuild(); it passed the check, so board, processor, cooler,
//      memory and power supply are there
// out: { board, cpu, cooler, psu, gpu, ssd – parts (gpu and ssd may be undefined), paste – bool,
//        sticks: [{ part, slot }], memory: { mode, gb, where } (memoryState of parts.js), mhz – speed
//        of the slowest stick, power: { draw, need } W, fps: { '1080p', '1440p', '4k' } | null without a card }
function facts(build) {
  const part = type => build[type]?.part;
  const [board, cpu, gpu] = [part('board'), part('cpu'), part('gpu')];
  return {
    board, cpu, gpu, cooler: part('cooler'), psu: part('psu'), ssd: part('ssd'), paste: build.cpu.paste,
    sticks: build.ram,
    memory: memoryState(build.ram, board),
    mhz: Math.min(...build.ram.map(stick => stick.part.mhz)),
    power: powerNeed(cpu, gpu),
    fps: gpu ? Object.fromEntries(Object.keys(TOP_FPS).map(res => [res, Math.round(gameFps(cpu, gpu, res))])) : null,
  };
}

// out: "16 GB DDR4-3200", the memory of a build in one phrase
const memoryText = f => `${f.memory.gb} GB ${f.board.ram}-${f.mhz}`;

// out: "6 cores / 12 threads · 4.4 GHz" of a processor
const cpuText = cpu => `${t('screen.cores', cpu)} · ${num(cpu.ghz, 1)} GHz`;

// out: "M.2 NVMe · PCIe 4.0" of a drive (only M.2 drives fit the board)
const ssdText = ssd => `M.2 NVMe · PCIe ${ssd.gen}.0`;

// ============================================================
// Screens
// ============================================================
// Monitor without a picture: a small notice in the middle of a black screen
function paintOff(g) {
  g.fillStyle = '#000';
  g.fillRect(0, 0, W, H);
  block(g, W / 2 - 300, H / 2 - 80, 600, 160, 20, '#10141a');
  print(g, t('screen.noSignal'), W / 2, H / 2, 68, { color: '#7a8696', align: 'center', maxWidth: 520 });
}

// Self-test of the board: the parts it found appear line by line, then the memory
// is counted through and the PC starts from its drive, or stops when it has none.
// in:  g, f – facts(), time – seconds since power-on
function paintPost(g, f, time) {
  const LEFT = 70, COL = 400, wide = W - COL - LEFT; // labels, values, room for a value
  const text = { font: MONO, maxWidth: wide };
  const { board, cpu, gpu, ssd } = f;
  g.fillStyle = '#000';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#0c2f4f';
  g.fillRect(0, 0, W, 100);
  print(g, t('screen.post.title'), LEFT, 52, 44, { font: MONO, weight: 700 });

  const rows = [
    () => print(g, t('screen.post.board', { board: fullName(board), socket: board.socket, chipset: board.chipset }), LEFT, 176, 46, { font: MONO, weight: 700, color: INK.accent, maxWidth: W - 2 * LEFT }),
    ['cpu', `${fullName(cpu)} · ${cpuText(cpu)}`],
    ['memory', `${memoryText(f)} · ${t(`screen.channel.${CHANNEL_KEY[f.memory.mode]}`)}`],
    y => RAM_SLOTS.forEach((slot, i) => {
      const stick = f.sticks.find(s => s.slot === slot);
      const x = COL + i * 340;
      print(g, slot, x, y, 40, { font: MONO, color: INK.muted });
      print(g, stick ? `${stick.part.gb} GB` : '–', x + 70, y, 40, { font: MONO, color: stick ? INK.text : INK.muted });
    }),
    ['storage', ssd ? `${fullName(ssd)} · ${ssdText(ssd)}` : t('screen.post.none'), ssd ? INK.text : INK.warn],
    ['graphics', gpu ? `${fullName(gpu)} · ${gpu.vram} GB` : `${t('screen.igpu')} (${fullName(cpu)})`],
  ];
  rows.slice(0, Math.floor(time / POST_STEP)).forEach((row, i) => {
    const y = 216 + i * 74;
    if (typeof row === 'function') return row(y);
    print(g, t(`screen.post.${row[0]}`), LEFT, y, 40, { font: MONO, color: INK.muted });
    print(g, row[1], COL, y, 40, { ...text, color: row[2] });
  });

  if (time < TEST_TIME[0]) return;
  const share = Math.min(1, (time - TEST_TIME[0]) / (TEST_TIME[1] - TEST_TIME[0]));
  const all = f.memory.gb * 1024;
  print(g, t('screen.post.test'), LEFT, 720, 40, { font: MONO, color: INK.muted });
  g.fillStyle = INK.edge;
  g.fillRect(COL, 700, 640, 40);
  g.fillStyle = INK.accent;
  g.fillRect(COL, 700, 640 * share, 40);
  print(g, t('screen.post.tested', { done: num(Math.round(all * share)), all: num(all) }), COL + 680, 720, 40, { font: MONO });

  if (share < 1) return;
  const wholeLine = { font: MONO, weight: 700, maxWidth: W - 2 * LEFT };
  if (ssd) return print(g, t('screen.post.ok', { drive: fullName(ssd) }), LEFT, 850, 42, { ...wholeLine, color: INK.ok });
  print(g, t('screen.post.noBoot'), LEFT, 850, 52, { ...wholeLine, color: INK.bad });
  print(g, t('screen.post.noBootHint'), LEFT, 930, 40, { font: MONO, color: INK.muted, maxWidth: W - 2 * LEFT });
}

// Start-up screen: a hexagon mark, the notice and a ring of running dots.
// in:  g, time – seconds the screen has been shown
function paintLogo(g, time) {
  const glow = g.createRadialGradient(W / 2, 430, 0, W / 2, 430, 900);
  glow.addColorStop(0, '#132338');
  glow.addColorStop(1, '#05070a');
  g.fillStyle = glow;
  g.fillRect(0, 0, W, H);
  g.globalAlpha = Math.min(1, time / 0.25);
  const hexagon = r => {
    g.beginPath();
    for (let i = 0; i < 6; i++) g.lineTo(W / 2 + r * Math.sin((i * Math.PI) / 3), 410 - r * Math.cos((i * Math.PI) / 3));
    g.closePath();
  };
  g.strokeStyle = INK.accent;
  g.lineWidth = 16;
  g.lineJoin = 'round';
  hexagon(130);
  g.stroke();
  g.fillStyle = INK.text;
  hexagon(52);
  g.fill();
  print(g, t('screen.logo'), W / 2, 670, 52, { align: 'center', weight: 600 });
  const lit = Math.floor(time * FRAME_RATE);
  for (let i = 0; i < 8; i++) {
    g.globalAlpha = 0.15 + 0.85 * (((i - lit) % 8 + 8) % 8) / 7;
    g.fillStyle = INK.accent;
    g.beginPath();
    g.arc(W / 2 + 40 * Math.sin((i * Math.PI) / 4), 800 - 40 * Math.cos((i * Math.PI) / 4), 8, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
}

// Frame of a dashboard tile with its icon and label; the caller fills the rest.
// in:  g, x, y, w, h, name – key of ICONS, label
// out: width of the label
function tile(g, x, y, w, h, name, label) {
  block(g, x, y, w, h, 20, INK.panel);
  g.strokeStyle = INK.edge;
  g.lineWidth = 2;
  g.stroke();
  icon(g, name, x + 28, y + 26, 46, INK.accent);
  return print(g, label.toLocaleUpperCase(getLang()), x + 90, y + 50, 30, { color: INK.muted, weight: 600, maxWidth: w - 118 });
}

// Tile of one part: its main value in large type, a line about it and a note,
// with a bar under the note when the part has something to measure.
// in:  g, col, row – place in the grid of part tiles, name – key of ICONS, label,
//      lines – { main, tag – small text after the main value (optional), sub, note,
//                share – 0..1 of the bar (optional), color – of the bar; red also colours the note }
function partTile(g, col, row, name, label, { main, tag, sub, note, share, color }) {
  const x = PAD + col * (TILE_W + GAP), y = TOP + row * (TILE_H + GAP);
  const maxWidth = TILE_W - 56;
  tile(g, x, y, TILE_W, TILE_H, name, label);
  const mainWidth = print(g, main, x + 28, y + 130, 68, { weight: 700, maxWidth });
  if (tag) print(g, tag, x + 48 + mainWidth, y + 140, 36, { color: INK.muted, maxWidth: maxWidth - mainWidth - 20 });
  print(g, sub, x + 28, y + 194, 36, { color: INK.muted, maxWidth });
  print(g, note, x + 28, y + 240, 32, { color: color === INK.bad ? color : INK.muted, maxWidth });
  if (share !== undefined) bar(g, x + 28, y + 266, maxWidth, 14, share, color);
}

// The four memory slots of the board as small sticks, the filled ones lit.
// in:  g, x, y – top left, sticks – [{ slot }]
function slotsPicture(g, x, y, sticks) {
  RAM_SLOTS.forEach((slot, i) => {
    const used = sticks.some(stick => stick.slot === slot);
    block(g, x + i * 38, y, 24, 64, 5, used ? INK.accent : INK.edge);
    print(g, slot, x + i * 38 + 12, y + 82, 20, { color: used ? INK.text : INK.muted, align: 'center' });
  });
}

// Estimated FPS at the three resolutions: number and bar each. A bar is full at the
// FPS that gives all game points of the grade; its tick stands at the playable 60 FPS.
// in:  g, x, y, w, h, fps – { '1080p', '1440p', '4k' } | null without a card, k – 0..1 fade-in of the bars
function fpsPanel(g, x, y, w, h, fps, k) {
  tile(g, x, y, w, h, 'fps', t('screen.fps.title'));
  if (!fps) return printWrapped(g, t('screen.fps.none'), x + w / 2, y + h / 2 + 30, 44, w - 100, INK.muted);
  Object.entries(fps).forEach(([res, value], i) => {
    const top = y + 92 + i * 132;
    const color = value >= PLAYABLE_FPS ? INK.ok : INK.warn;
    const tick = PLAYABLE_FPS / TOP_FPS[res];
    print(g, RES_LABEL[res], x + 28, top + 46, 48, { weight: 600 });
    print(g, 'FPS', x + w - 28, top + 56, 30, { color: INK.muted, align: 'right' });
    print(g, String(value), x + w - 96, top + 42, 88, { weight: 700, color, align: 'right' });
    bar(g, x + 28, top + 94, w - 56, 16, (k * value) / TOP_FPS[res], color, tick);
    print(g, String(PLAYABLE_FPS), x + 28 + (w - 56) * tick, top + 130, 22, { color: INK.muted, align: 'center' });
  });
}

// Grade of the build: letter, score and the best score the level's budget can reach.
// in:  g, x, y, w, h, report – of main.js ({ grade, score, level, best? }) or null
//      while the build is not graded yet, k – 0..1 fade-in of the bar
function gradePanel(g, x, y, w, h, report, k) {
  const labelWidth = tile(g, x, y, w, h, 'grade', t('screen.grade.title'));
  if (!report) return print(g, t('screen.grade.wait'), x + w / 2, y + h / 2 + 30, 44, { color: INK.muted, align: 'center', maxWidth: w - 80 });
  const { grade, score, level, best } = report;
  const color = GRADE_INK[grade[0]];
  const side = x + 300, wide = w - 328; // text column right of the letter
  print(g, t(level.nameKey), x + w - 28, y + 50, 30, { color: INK.accent, align: 'right', maxWidth: w - 148 - labelWidth });
  g.globalAlpha = 0.16;
  block(g, x + 28, y + 96, 244, 244, 30, color);
  g.globalAlpha = 1;
  g.strokeStyle = color;
  g.lineWidth = 5;
  g.stroke();
  print(g, grade, x + 150, y + 224, 150, { weight: 700, color, align: 'center', maxWidth: 210 });
  const scoreWidth = print(g, String(score), side, y + 150, 112, { weight: 700 });
  print(g, '/ 100', side + scoreWidth + 18, y + 166, 46, { color: INK.muted });
  bar(g, side, y + 226, wide, 14, (k * score) / 100, color, best ? best.score / 100 : undefined);
  print(g, t('screen.grade.best'), side, y + 276, 30, { color: INK.muted, maxWidth: wide });
  print(g, best ? `${best.score} / 100 · ${best.grade}` : '…', side, y + 322, 42, { weight: 700, maxWidth: wide });
}

// System information dashboard: six part tiles, FPS and grade.
// in:  g, f – facts(), report – grade report or null, k – 0..1 progress of the fade-in
function paintDash(g, f, report, k) {
  const { board, cpu, gpu, cooler, psu, ssd, power } = f;
  const grow = ease(k);
  const glow = g.createRadialGradient(0, 0, 0, 0, 0, 1400);
  glow.addColorStop(0, '#12202f');
  glow.addColorStop(1, INK.bg);
  g.fillStyle = glow;
  g.fillRect(0, 0, W, H);
  icon(g, 'info', PAD, 28, 50, INK.accent);
  const titleWidth = print(g, t('screen.title'), PAD + 68, 54, 46, { weight: 700 });
  print(g, `${fullName(board)} · ${board.socket}`, W - PAD, 54, 34, { color: INK.muted, align: 'right', maxWidth: W - 2 * PAD - 120 - titleWidth });

  partTile(g, 0, 0, 'cpu', t('cat.cpu'), {
    main: cpu.name, sub: `${cpu.brand} · ${cpuText(cpu)}`,
    note: t('screen.perf', cpu), share: (grow * cpu.perf) / 100, color: INK.accent,
  });
  partTile(g, 1, 0, 'gpu', t('cat.gpu'), gpu
    ? { main: gpu.name, sub: `${gpu.brand} · ${t('screen.gpu.vram', gpu)} · ${gpu.watts} W`, note: t('screen.perf', gpu), share: (grow * gpu.perf) / 100, color: INK.accent }
    : { main: t('screen.igpu'), sub: t('screen.igpu.of', { cpu: fullName(cpu) }), note: t('screen.gpu.none') });
  const sizes = f.sticks.map(stick => stick.part.gb);
  partTile(g, 0, 1, 'ram', t('cat.ram'), {
    main: `${f.memory.gb} GB`,
    sub: `${board.ram}-${f.mhz} · ${new Set(sizes).size === 1 ? `${sizes.length} × ${sizes[0]} GB` : sizes.map(gb => `${gb} GB`).join(' + ')}`,
    note: `${capital(t(`screen.channel.${CHANNEL_KEY[f.memory.mode]}`))} · ${f.memory.where}`,
  });
  slotsPicture(g, PAD + TILE_W - 28 - 138, TOP + TILE_H + GAP + 70, f.sticks);
  partTile(g, 1, 1, 'ssd', t('cat.ssd'), { main: sizeText(ssd.gb), sub: fullName(ssd), note: ssdText(ssd) });
  const supplied = psu.watts >= power.need; // with the reserve the grade asks for
  partTile(g, 0, 2, 'psu', t('cat.psu'), {
    main: `${psu.watts} W`, tag: `80 PLUS ${psu.rating}`, sub: fullName(psu),
    note: t('screen.psu.load', { draw: power.draw, watts: psu.watts, pct: Math.round((100 * power.draw) / psu.watts) }),
    share: (grow * power.draw) / psu.watts, color: supplied ? INK.ok : INK.warn,
  });
  const cooled = f.paste && cooler.tdp >= cpu.watts;
  partTile(g, 1, 2, 'cooler', t('cat.cooler'), {
    main: cooler.name, sub: `${cooler.brand} · ${t(`spec.kind.${cooler.kind}`)}`,
    note: f.paste ? t('screen.cool.heat', { watts: cpu.watts, tdp: cooler.tdp }) : t('screen.cool.noPaste'),
    share: (grow * cpu.watts) / cooler.tdp, color: cooled ? INK.ok : INK.bad,
  });

  fpsPanel(g, SIDE_X, TOP, SIDE_W, FPS_H, f.fps, grow);
  gradePanel(g, SIDE_X, TOP + FPS_H + GAP, SIDE_W, H - PAD - TOP - FPS_H - GAP, report, grow);

  if (k >= 1) return;
  g.globalAlpha = 1 - k; // the picture comes up out of black
  g.fillStyle = '#000';
  g.fillRect(0, 0, W, H);
  g.globalAlpha = 1;
}

// ============================================================
// Monitor of the game
// ============================================================
// Paints the monitor from now on: follows the power of the PC, the grade and the language.
// in:  ctx – shared context of main.js: monitor ({ canvas, context, texture } of makeMonitor),
//      getBuild(), on(); events used: power(on), graded(report), update(dt, time)
export function initScreen(ctx) {
  const { canvas, context: g, texture } = ctx.monitor;
  let stage = 'off';   // 'off' | 'post' | 'halt' (no boot device) | 'logo' | 'dash'
  let since = null;    // game time at which the stage began (null: at the next update)
  let time = 0;        // seconds the stage has been shown
  let frame = 0;       // animation frame of the stage that is on the screen
  let build = null;    // facts() of the running build
  let report = null;   // its grade report, once main.js has graded it

  // Repaints the stage as it looks at its current time
  function paint() {
    g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ({
      off: () => paintOff(g),
      post: () => paintPost(g, build, time),
      halt: () => paintPost(g, build, STAGE_TIME.post),
      logo: () => paintLogo(g, time),
      dash: () => paintDash(g, build, report, Math.min(1, time / STAGE_TIME.dash)),
    })[stage]();
    texture.needsUpdate = true;
  }

  // Starts a stage. in: next – stage name
  function show(next) {
    stage = next;
    since = null;
    time = 0;
    frame = 0;
    paint();
  }

  // Every frame: the running stage moves on and is repainted FRAME_RATE times a
  // second; 'off', 'halt' and the dashboard after its fade-in stand still.
  // in:  now – game time in seconds, the clock main.js opens the grade window by
  function update(now) {
    const length = STAGE_TIME[stage];
    if (!length || (stage === 'dash' && time >= length)) return;
    since ??= now;
    time = now - since;
    const over = time >= length;
    if (over && stage !== 'dash') return show(stage === 'logo' ? 'dash' : build.ssd ? 'logo' : 'halt');
    const next = Math.floor(time * FRAME_RATE);
    if (!over && next === frame) return;
    frame = next;
    paint();
  }

  ctx.on('power', on => {
    build = on ? facts(ctx.getBuild()) : null;
    report = null;
    show(on ? 'post' : 'off');
  });
  ctx.on('graded', graded => {
    report = graded;
    if (stage === 'dash') paint();
  });
  ctx.on('update', (dt, now) => update(now));
  onLangChange(paint);
  paint();
}
