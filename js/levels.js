/*
 * PC Builder 3D – levels.js
 * The five levels of the game (each one a budget) and the search for
 * the best score each budget can reach.
 * Pure logic: no DOM, no three.js.
 * Author:  Andrii Kolomiiets
 * Version: 3.2, 2026-12-01
 */

import { addMessages } from './i18n.js';
import { CATALOG, cableProblem, checkBuild, fitProblem, gradeBuild, gradeLimit } from './parts.js';

// ============================================================
// Texts
// ============================================================
addMessages({
  en: {
    'level.1.name': 'Basic build',
    'level.1.brief': 'Build the best PC you can for this money. It cannot be fast, so the grade will not climb high: make every euro and every screw count.',
    'level.2.name': 'Entry level',
    'level.2.brief': 'Build the best PC you can for this money. It is enough for a real graphics card, if the rest of the PC stays modest.',
    'level.3.name': 'Mid-range',
    'level.3.brief': 'Build the best PC you can for this money. A strong graphics card fits now: do not let a weak processor or a small power supply hold it back.',
    'level.4.name': 'High-end',
    'level.4.brief': 'Build the best PC you can for this money. High-end parts are within reach, but not all of them at once.',
    'level.5.name': 'Dream machine',
    'level.5.brief': 'Build the best PC you can for this money. The fastest graphics card fits, the most expensive part in every category does not.',
  },
  sk: {
    'level.1.name': 'Základná zostava',
    'level.1.brief': 'Postavte za tieto peniaze čo najlepší počítač. Rýchly nebude, preto známka vysoko nevystúpi: nech sa počíta každé euro a každá skrutka.',
    'level.2.name': 'Nižšia trieda',
    'level.2.brief': 'Postavte za tieto peniaze čo najlepší počítač. Na poriadnu grafickú kartu to stačí, ak zvyšok počítača zostane skromný.',
    'level.3.name': 'Stredná trieda',
    'level.3.brief': 'Postavte za tieto peniaze čo najlepší počítač. Zmestí sa už silná grafická karta: nedovoľte, aby ju brzdil slabý procesor alebo malý zdroj.',
    'level.4.name': 'Vyššia trieda',
    'level.4.brief': 'Postavte za tieto peniaze čo najlepší počítač. Diely najvyššej triedy sú na dosah, ale nie všetky naraz.',
    'level.5.name': 'Vysnívaný stroj',
    'level.5.brief': 'Postavte za tieto peniaze čo najlepší počítač. Najrýchlejšia grafická karta sa zmestí, najdrahší diel v každej kategórii už nie.',
  },
});

// ============================================================
// Levels
// A level is a budget: EUR the shop accepts in total. Every level is graded
// on the same scale (gradeBuild in parts.js), so the budget decides how
// high the grade can go; reaching that ceiling is the aim of the level.
// ============================================================
export const LEVELS = [
  { id: 1, nameKey: 'level.1.name', briefKey: 'level.1.brief', budget: 700 },
  { id: 2, nameKey: 'level.2.name', briefKey: 'level.2.brief', budget: 1000 },
  { id: 3, nameKey: 'level.3.name', briefKey: 'level.3.brief', budget: 1500 },
  { id: 4, nameKey: 'level.4.name', briefKey: 'level.4.brief', budget: 3500 },
  { id: 5, nameKey: 'level.5.name', briefKey: 'level.5.brief', budget: 7200 },
];

// ============================================================
// Best score of a level
// Every build that fits together and stays inside the budget is tried:
// board ↔ processor socket, cooler bracket, memory type as 1, 2 or 4
// equal sticks, M.2 drive, a graphics card or none, ATX power supply.
// Parts that fit nowhere (laptop memory, SATA drive, SFX supply) are left
// out by fitProblem(). Each build is graded as if it was assembled
// perfectly; one that does not start (supply too weak or without the
// plug of the card) cannot win.
// The search goes through the pairs of processor and graphics card, the
// most promising first, and stops at the first pair whose score limit
// (gradeLimit) is below the best score it already has. A pair that can
// only equal that score is tried with less money than the best build cost.
// ============================================================
const STICK_SLOTS = { 1: ['A2'], 2: ['A2', 'B2'], 4: ['A1', 'A2', 'B1', 'B2'] };
const NOTHING = { score: 0, grade: 'F', price: 0, parts: [] }; // no build fits the budget

const results = new Map(); // level id → its best score, searched once

// Parts of one type that can be put into a build. in: type, build – the parts chosen so far; out: [part]
const fitting = (type, build) => CATALOG.filter(p => p.type === type && !fitProblem(p, { type }, build));

// Price of a list of parts; a missing part (no graphics card) is free. in: [part | null] – out: EUR
const price = parts => parts.reduce((sum, p) => sum + (p?.price ?? 0), 0);

// Gives the page a turn (drawing, input) before the work goes on. out: Promise
const pause = () => globalThis.scheduler?.yield?.() ?? new Promise(resolve => setTimeout(resolve));

// A part the way a build holds it, every screw in. in: part | null – out: { part, screws, screwsNeeded } | null
const placed = part => part && { part, screws: 1, screwsNeeded: 1 };

// A perfectly assembled build of the given parts, finished inside the full-points time:
// every screw, the lever, the paste, the switch and every cable that can be plugged in.
// in:  parts – { board, cpu, cooler, ram: [stick, ...], ssd, gpu | null, psu }
// out: build as ctx.getBuild() makes it (see parts.js)
function perfectBuild({ board, cpu, cooler, ram, ssd, gpu, psu }) {
  const build = {
    board: placed(board),
    cpu: { part: cpu, locked: true, paste: true },
    cooler: placed(cooler),
    ram: ram.map((part, i) => ({ part, slot: STICK_SLOTS[ram.length][i] })),
    ssd: placed(ssd),
    gpu: placed(gpu),
    psu: { ...placed(psu), switchOn: true },
    cables: { main: true, cpu: true, gpu: false, wall: true },
    spent: price([board, cpu, cooler, ...ram, ssd, gpu, psu]),
    seconds: 0,
  };
  build.cables.gpu = Boolean(gpu) && !cableProblem('gpu', build);
  return build;
}

// Every processor with every graphics it can show a picture with (a card, or null for its
// integrated graphics) and the score limit of that pair, the highest limit first.
// out: [{ cpu, gpu, limit }]
function pairs() {
  const cards = fitting('gpu', {});
  return fitting('cpu', {})
    .flatMap(cpu => [...(cpu.igpu ? [null] : []), ...cards].map(gpu => ({ cpu, gpu, limit: gradeLimit(cpu, gpu) })))
    .sort((a, b) => b.limit - a.limit);
}

// Every platform the budget can pay for around a processor and its graphics: a board
// the processor fits, with a cooler and memory that fit the board.
// in: pair – { cpu, gpu, limit }, budget – EUR; out: iterator of { board, cpu, gpu, cooler, ram: [stick, ...], limit }
function* platforms(pair, budget) {
  const { cpu, gpu } = pair;
  for (const board of fitting('board', {})) {
    const chosen = { board: { part: board } };
    if (fitProblem(cpu, { type: 'cpu' }, chosen)) continue;
    const sticks = fitting('ram', chosen).flatMap(stick => Object.keys(STICK_SLOTS).map(n => Array(Number(n)).fill(stick)));
    for (const cooler of fitting('cooler', chosen)) {
      for (const ram of sticks) if (price([board, cpu, gpu, cooler, ...ram]) <= budget) yield { ...pair, board, cooler, ram };
    }
  }
}

// Tries every drive and power supply the money still pays for on a platform and keeps
// the best build: the highest score, the cheapest among equal scores. A platform whose
// limit only equals the best score has to be cheaper than the best build to count.
// in:  level, platform – { board, cpu, gpu, cooler, ram, limit }, best – { score, grade, price, parts } so far
// out: the best after this platform
function finish(level, platform, best) {
  const { board, cpu, gpu, cooler, ram, limit } = platform;
  const chosen = { board: { part: board }, cpu: { part: cpu } };
  const money = limit > best.score ? level.budget : best.price - 1;
  const left = money - price([board, cpu, gpu, cooler, ...ram]);
  for (const ssd of fitting('ssd', chosen)) {
    for (const psu of fitting('psu', chosen)) {
      if (ssd.price + psu.price > left) continue;
      const build = perfectBuild({ ...platform, ssd, psu });
      const { score, grade } = gradeBuild(build, level);
      const better = score > best.score || (score === best.score && build.spent < best.price);
      if (better && checkBuild(build).passed) best = { score, grade, price: build.spent, parts: [board, cpu, cooler, ...ram, ssd, gpu, psu] };
    }
  }
  return best;
}

// Searches the catalog for the best build of a level (some hundredths of a second).
// in: level – out: { score, grade, price, parts: [part id, ...] }
function search(level) {
  let best = { ...NOTHING, score: -1 };
  for (const pair of pairs()) {
    if (pair.limit < best.score) break;
    for (const platform of platforms(pair, level.budget)) best = finish(level, platform, best);
  }
  return best.score < 0 ? NOTHING : { ...best, parts: best.parts.filter(Boolean).map(p => p.id) };
}

// Best score the budget of a level can reach with a perfect assembly; searched once per level.
// in:  level – one of LEVELS
// out: { score, grade, price /* EUR of that build */, parts: [part id, ...] /* one id per memory stick */ }
export function bestScoreSync(level) {
  if (!results.has(level.id)) results.set(level.id, search(level));
  return results.get(level.id);
}

// The same without holding up the caller: the search starts after the page had its turn.
// in: level – one of LEVELS; out: Promise of the result of bestScoreSync()
export const bestScore = level => pause().then(() => bestScoreSync(level));
