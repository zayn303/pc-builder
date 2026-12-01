/*
 * PC Builder 3D – parts.js
 * Part catalog, motherboard spec, build steps and the build check rules.
 * Author:  Andrii Kolomiiets
 * Version: 1.0, 2026-12-01
 */

// ============================================================
// Motherboard (pre-installed in the case)
// ============================================================
export const BOARD = {
  name: 'MSI B550-A PRO',
  socket: 'AM4',
  ram: 'DDR4',
};

// ============================================================
// Catalog – some parts are wrong on purpose, so the check has
// something to teach (Intel CPU, DDR5 RAM, weak PSU for RTX 4090)
// ============================================================
export const CATEGORIES = [
  { type: 'cpu', label: 'Processor' },
  { type: 'cooler', label: 'CPU cooler' },
  { type: 'ram', label: 'Memory' },
  { type: 'ssd', label: 'Storage' },
  { type: 'gpu', label: 'Graphics card' },
  { type: 'psu', label: 'Power supply' },
];

export const CATALOG = [
  { id: 'cpu-r5-5600', type: 'cpu', name: 'AMD Ryzen 5 5600', short: 'RYZEN 5', spec: 'Socket AM4 · 6 cores · 65 W', socket: 'AM4', watts: 65, ghz: 3.5, igpu: false },
  { id: 'cpu-i5-12400', type: 'cpu', name: 'Intel Core i5-12400', short: 'CORE i5', spec: 'Socket LGA1700 · 6 cores · 65 W', socket: 'LGA1700', watts: 65, ghz: 2.5, igpu: true },
  { id: 'cooler-wraith', type: 'cooler', name: 'AMD Wraith Stealth', spec: 'Stock cooler · AM4 mount', sockets: ['AM4'] },
  { id: 'ram-ddr4', type: 'ram', name: 'Kingston Fury 16 GB DDR4-3200', short: 'DDR4 16GB', spec: 'DDR4 · 16 GB · one stick', ram: 'DDR4', gb: 16 },
  { id: 'ram-ddr5', type: 'ram', name: 'Kingston Fury 16 GB DDR5-5600', short: 'DDR5 16GB', spec: 'DDR5 · 16 GB · one stick', ram: 'DDR5', gb: 16 },
  { id: 'ssd-980', type: 'ssd', name: 'Samsung 980 1 TB', short: 'SAMSUNG 980', spec: 'M.2 NVMe · 1 TB' },
  { id: 'gpu-4060', type: 'gpu', name: 'GeForce RTX 4060', short: 'RTX 4060', spec: '115 W · 2 slots', watts: 115, len: 2.0, thick: 0.32, fans: 2 },
  { id: 'gpu-4090', type: 'gpu', name: 'GeForce RTX 4090', short: 'RTX 4090', spec: '450 W · 3.5 slots', watts: 450, len: 2.3, thick: 0.55, fans: 3 },
  { id: 'psu-450', type: 'psu', name: 'be quiet! System Power 450 W', short: '450 W', spec: '450 W · 80+ Bronze', watts: 450 },
  { id: 'psu-650', type: 'psu', name: 'Corsair RM650 650 W', short: '650 W', spec: '650 W · 80+ Gold', watts: 650 },
];

// ============================================================
// Suggested build order shown in the bottom bar
// ============================================================
export const STEPS = [
  { type: 'cpu', text: 'Put the processor into the CPU socket.' },
  { type: 'cooler', text: 'Mount the cooler on top of the processor.' },
  { type: 'ram', text: 'Insert memory. Two sticks go into A2 and B2.' },
  { type: 'ssd', text: 'Install the SSD into the M.2 slot.' },
  { type: 'gpu', text: 'Insert the graphics card into the PCIe x16 slot.' },
  { type: 'psu', text: 'Place the power supply into its bay.' },
];

// ============================================================
// Build check
// in:  slots – array of { id, type, label, short, part }
// out: { items: [{ level: 'ok'|'warn'|'error', text }],
//        bad: ids of slots holding a wrong part, passed: bool }
// ============================================================
export function checkBuild(slots) {
  const items = [];
  const bad = new Set();
  const add = (level, text, slotId) => {
    items.push({ level, text });
    if (slotId && level === 'error') bad.add(slotId);
  };
  const installed = type => slots.filter(s => s.type === type && s.part);

  const cpu = installed('cpu')[0];
  const cooler = installed('cooler')[0];
  const sticks = installed('ram');
  const ssd = installed('ssd')[0];
  const gpu = installed('gpu')[0];
  const psu = installed('psu')[0];

  // --- processor ---
  if (!cpu) add('error', 'No processor installed.');
  else if (cpu.part.socket !== BOARD.socket) add('error', `${cpu.part.name} needs socket ${cpu.part.socket}, but this board has ${BOARD.socket}. Choose an ${BOARD.socket} processor.`, cpu.id);
  else add('ok', `${cpu.part.name} fits the ${BOARD.socket} socket.`);

  // --- cooler ---
  if (!cooler) {
    if (cpu) add('error', 'No CPU cooler. The processor would overheat within seconds.');
  } else if (cpu && !cooler.part.sockets.includes(cpu.part.socket)) {
    add('error', `${cooler.part.name} does not mount on socket ${cpu.part.socket}.`, cooler.id);
  } else {
    add('ok', `${cooler.part.name} is mounted.`);
  }

  // --- memory ---
  const wrongRam = sticks.filter(s => s.part.ram !== BOARD.ram);
  if (!sticks.length) add('error', 'No memory installed. The PC cannot start without RAM.');
  wrongRam.forEach(s => add('error', `${s.part.ram} memory in slot ${s.short} does not fit. This board takes ${BOARD.ram} only, and the notch sits in a different place.`, s.id));
  if (sticks.length && !wrongRam.length) {
    const gb = sticks.reduce((sum, s) => sum + s.part.gb, 0);
    const where = sticks.map(s => s.short).sort().join(' + ');
    const channels = new Set(sticks.map(s => s.short[0]));
    if (sticks.length === 1) add('warn', `One stick (${gb} GB) runs in single channel. Two sticks in A2 + B2 are faster.`);
    else if (sticks.length === 2 && channels.size === 1) add('warn', `Both sticks are in channel ${where[0]} (${where}), so memory runs in single channel. Move them to A2 + B2.`);
    else if (sticks.length === 2 && where !== 'A2 + B2') add('warn', `The board manual asks for A2 + B2 when you use two sticks. They are in ${where} now.`);
    else if (sticks.length === 3) add('warn', 'Three sticks: use two or four so both channels match.');
    else add('ok', `${gb} GB ${BOARD.ram} in dual channel (${where}).`);
  }

  // --- graphics ---
  if (gpu) add('ok', `${gpu.part.name} is in the PCIe x16 slot.`);
  else if (cpu && !cpu.part.igpu) add('error', `${cpu.part.name} has no integrated graphics. Install a graphics card, or the monitor stays black.`);
  else if (cpu) add('warn', 'No graphics card. The monitor will use the integrated graphics of the processor.');

  // --- storage ---
  if (ssd) add('ok', `${ssd.part.name} is in the M.2 slot.`);
  else add('warn', 'No storage. The PC reaches the BIOS, but there is nowhere to install an operating system.');

  // --- power: 75 W for board, fans and drives, plus 30 % headroom ---
  if (!psu) {
    add('error', 'No power supply. Nothing can turn on.');
  } else {
    const draw = 75 + (cpu?.part.watts ?? 0) + (gpu?.part.watts ?? 0);
    const need = Math.ceil((draw * 1.3) / 50) * 50;
    if (psu.part.watts < need) add('error', `The parts draw about ${draw} W, so the build needs a supply of at least ${need} W. The ${psu.part.watts} W unit is too weak.`, psu.id);
    else add('ok', `The ${psu.part.watts} W supply covers the ${draw} W the parts draw (${need} W recommended).`);
  }

  return { items, bad: [...bad], passed: !items.some(i => i.level === 'error') };
}
