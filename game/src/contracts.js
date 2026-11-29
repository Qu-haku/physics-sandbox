import { BUDGET, CUT_LINE, FLOOR, GOAL } from './config.js';
import { addPart } from './parts.js';

export const CONTRACTS = [
  { name: 'Demolition', code: 'A', brief: ['Drop every red block below', 'the cut line in 3 shots.'], hint: 'Aim at the foot of the tower.' },
  { name: 'Payload', code: 'B', brief: ['Deliver the yellow crate', 'fully inside the green bay.'], hint: 'The bay brakes the crate.' },
  { name: 'Free build', code: 'C', brief: ['Build whatever you want.', 'File an invoice when ready.'], hint: 'Parts and impacts earn points.' }
];

export function buildTower(world, x = 719) {
  for (let row = 0; row < 7; row++) {
    for (const side of [-1, 1]) {
      addPart(world, 'block', { x: x + side * 33, y: FLOOR - 16 - row * 32, w: 63, h: 32 },
        { marked: row >= 4, protected: true });
    }
  }
}

export function setupContract(world, index) {
  if (index !== 2) addPart(world, 'cannon', { x: 194, y: 594, angle: -.035 }, { protected: true });
  let crate;
  if (index === 0) buildTower(world);
  if (index === 1) crate = addPart(world, 'crate', { x: 559, y: FLOOR - 26 }, { protected: true });
  return { index, crate, budget: BUDGET, placed: 0, shots: 0, chaos: 0, hold: 0, result: null };
}

export function getProgress(world, job) {
  if (job.index === 0) {
    const marked = world.parts.filter(body => body.part.marked);
    const below = marked.filter(body => body.bounds.min.y >= CUT_LINE).length;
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
      Math.max(0, 500 + Math.floor(job.chaos) + job.budget - job.shots * 25),
    parts: job.placed, shots: job.shots
  };
}
