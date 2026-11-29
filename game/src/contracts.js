import { BILL_RATES, BUDGET, CUT_LINE, FLOOR, GOAL } from './config.js';
import { addPart } from './parts.js';

export const CONTRACTS = [
  { name: 'Demolition', code: 'A', brief: ['Drop every red block below', 'the cut line in 3 shots.'], hint: 'Aim at the foot of the tower.' },
  { name: 'Payload', code: 'B', brief: ['Deliver the yellow crate', 'fully inside the green bay.'], hint: 'The bay brakes the crate.' },
  { name: 'Free build', code: 'C', brief: ['Build whatever you want.', 'File an invoice when ready.'], hint: 'TNT and ammo add charges.' }
];

export function buildTower(world, x = 685) {
  const part = (kind, dx, y, w, h, angle = 0, marked = false) => {
    const body = addPart(world, kind, { x: x + dx, y, w, h, angle }, { marked, protected: true });
    // Start the preassembled structure at rest. Impacts and TNT wake the pieces.
    window.Matter.Sleeping.set(body, true);
  };
  for (const column of [-148, 0, 148]) {
    part('steel', column, FLOOR - 54, 108, 17, Math.PI / 2);
    for (const y of [464, 388, 312]) part('wood', column, y, 58, 15, Math.PI / 2);
  }
  for (const span of [-74, 74]) {
    for (const y of [506, 430, 354, 278]) part(y === 506 ? 'steel' : 'wood', span, y, 146, 17);
    part('steel', span, 555, 156, 12, span < 0 ? -.57 : .57);
    part('block', span - 34, 475, 49, 35, 0, true);
    part('block', span + 33, 475, 49, 35, 0, true);
    part('block', span + 18, 323, 53, 35, 0, true);
  }
  part('tnt', -171, FLOOR - 21, 30, 42);
  part('tnt', -87, FLOOR - 21, 30, 42);
}

export function demolitionAim(world) {
  const barrel = world.parts.find(body => body.part.kind === 'tnt' && body.part.protected);
  if (barrel) return { x: barrel.position.x, y: barrel.position.y + 9 };
}

const belowLine = body => body.part.marked && body.vertices.every(vertex => vertex.y >= CUT_LINE);

export function recordDemolition(world, job) {
  const newlyBelow = world.parts.filter(body => belowLine(body) && !job.demolished.has(body));
  for (const body of newlyBelow) job.demolished.add(body);
  return newlyBelow;
}

export function billLines(job) {
  return [
    ['blocks', 'DEMOLISHED BLOCKS', job.demolished.size, BILL_RATES.blocks],
    ['tnt', 'TNT DETONATIONS', job.detonations, BILL_RATES.tnt],
    ['ammo', 'CANNON AMMO FEE', job.shots, BILL_RATES.ammo]
  ].map(([id, label, count, rate]) => ({ id, label, count, rate, amount: count * rate }));
}

export function totalBill(lines) {
  return lines.reduce((sum, line) => sum + line.amount, 0);
}

export function money(amount) {
  return `${amount < 0 ? '−' : ''}$${Math.abs(amount).toLocaleString('en-US', {
    minimumFractionDigits: 2, maximumFractionDigits: 2
  })}`;
}

export function setupContract(world, index, title = false) {
  if (index !== 2) addPart(world, 'cannon', { x: 194, y: 594, angle: -.035 }, { protected: true });
  let crate;
  if (index === 0 && !title) buildTower(world);
  if (index === 1) crate = addPart(world, 'crate', { x: 559, y: FLOOR - 26 }, { protected: true });
  return { index, crate, budget: BUDGET, placed: 0, shots: 0, chaos: 0, hold: 0, result: null,
    demolished: new Set(), detonations: 0 };
}

export function getProgress(world, job) {
  if (job.index === 0) {
    const marked = world.parts.filter(body => body.part.marked);
    const below = marked.filter(belowLine).length;
    return { ready: marked.length > 0 && below === marked.length, label: `${below} / ${marked.length} BELOW LINE`, value: marked.length ? below / marked.length : 0 };
  }
  if (job.index === 1) {
    const { bounds } = job.crate;
    const ready = bounds.min.x >= GOAL.x && bounds.max.x <= GOAL.x + GOAL.w &&
      bounds.min.y >= GOAL.y && bounds.max.y <= FLOOR + 3;
    return { ready, label: ready ? 'CRATE IN BAY' : 'AWAITING DELIVERY', value: ready ? 1 : 0 };
  }
  return { ready: job.placed > 0, label: `${job.placed + Math.floor(job.chaos)} POINTS EARNED`, value: Math.min(1, job.placed / 10) };
}

export function updateContract(world, job) {
  if (job.result || job.index === 2) return false;
  const { ready } = getProgress(world, job);
  job.hold = ready ? job.hold + 1 : 0;
  return job.hold >= (job.index === 1 ? 4 : 20);
}

export function finishContract(job) {
  job.result = {
    score: job.index === 2 ? job.placed + Math.floor(job.chaos) :
      Math.max(0, 500 + Math.floor(job.chaos) + job.budget - job.shots * BILL_RATES.ammo),
    parts: job.placed, shots: job.shots
  };
}
