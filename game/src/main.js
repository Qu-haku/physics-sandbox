import { FLOOR, STEP, TOOLS } from './config.js';
import { createAudio } from './audio.js';
import { billLines, demolitionAim, finishContract, getProgress, money, recordDemolition, setupContract, totalBill, updateContract } from './contracts.js';
import { addPopup, advanceEffects, burst, createEffects } from './effects.js';
import { connectInput, fitCanvas } from './input.js';
import { addPart, bodyAt, buildPart, jointPoints, placementFor, removeJoint, removePart, updateJoints } from './parts.js';
import { createRandom } from './random.js';
import { inside, render } from './render.js';
import { stageShot } from './shots.js';
import { createWorld, paintYard } from './world.js';

const { Body, Engine, Events, Sleeping } = window.Matter;
const canvas = document.querySelector('#game');
const status = document.querySelector('#status');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? '1') | 0;
const view = {};
const game = {
  art: paintYard(), audio: createAudio(), completed: new Set(), buttons: [],
  phase: 'title', frozen: false, grid: false, pointer: null
};
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function note(message) {
  game.notice = message;
  game.noticeUntil = game.tick + 165;
  status.textContent = message;
}

function start(index, phase = 'play') {
  Object.assign(game, {
    world: createWorld(), effects: createEffects(createRandom(seed + index * 29)),
    phase, tick: 0, tool: 0, scale: 1, rotation: 0, paused: false,
    drag: null, notice: '', trail: [], projectile: null, lastFired: -90, hideGhost: false, showcaseAction: false,
    explosions: new Set(), activeCannon: null
  });
  game.job = setupContract(game.world, index, phase === 'title');
  Events.on(game.world.engine, 'collisionStart', ({ pairs }) => {
    for (const pair of pairs) onImpact(pair);
  });
  canvas.dataset.phase = phase;
  canvas.dataset.contract = String(index);
  status.textContent = phase === 'title' ? 'Crumbleworks. Press Enter to start.' : 'Contract loaded.';
  if (game.buttons.length) render(ctx, view, game, actions);
}

function onImpact({ bodyA: a, bodyB: b, collision }) {
  const vx = a.velocity.x - b.velocity.x;
  const vy = a.velocity.y - b.velocity.y;
  const force = Math.abs(vx * collision.normal.x + vy * collision.normal.y);
  if (force < 3.8) return;
  for (const body of [a, b]) if (body.isSleeping) Sleeping.set(body, false);
  const support = collision.supports[0] ?? a.position;
  const { x, y } = support;
  const steel = [a, b].some(body => ['steel', 'shot', 'cannon'].includes(body.part?.kind));
  burst(game.effects, x, y, Math.min(42, force), steel ? 'steel' : 'wood');
  game.job.chaos += force * .32;
  game.audio.play(steel ? 'clink' : force > 10 ? 'crack' : 'thud');
  if (force >= 7) for (const body of [a, b]) {
    if (body.part?.kind === 'tnt') game.explosions.add(body);
  }
}

function explode(body) {
  if (!game.world.parts.includes(body)) return;
  const { x, y } = body.position;
  const before = totalBill(billLines(game.job));
  removePart(game.world, body);
  game.job.detonations++;
  addPopup(game.effects, 'TNT BLAST', totalBill(billLines(game.job)) - before, x, y);
  burst(game.effects, x, y, 49, 'blast');
  game.job.chaos += 22;
  game.audio.play('boom');
  for (const other of game.world.parts) {
    if (body.part.protected && other.part.protected && other.isSleeping) Sleeping.set(other, false);
    const dx = other.position.x - x;
    const dy = other.position.y - y;
    const distance = Math.hypot(dx, dy);
    const towerBlast = body.part.protected && other.part.protected;
    const radius = towerBlast ? 190 : 148;
    if (distance >= radius || other.isStatic) continue;
    const force = (1 - distance / radius) * (towerBlast ? 16 : 24);
    Body.setVelocity(other, {
      x: other.velocity.x + (dx / Math.max(1, distance)) * force,
      y: other.velocity.y + (towerBlast ? -.15 : dy / Math.max(1, distance) - .35) * force
    });
    Body.setAngularVelocity(other, other.angularVelocity + Math.sign(dx) * force * .05);
    if (distance < 103 && other.part.kind === 'tnt') game.explosions.add(other);
  }
}

function fire() {
  if (game.phase !== 'play') return;
  if (game.job.index === 0 && game.job.shots >= 3) return note('SHOT LIMIT REACHED  /  RETRY OR BUILD');
  if (game.tick - game.lastFired < 23) return note('CANNON RELOADING');
  const cannon = game.activeCannon ?? game.world.parts.filter(body => body.part.kind === 'cannon').at(-1);
  if (!cannon) return note('PLACE A CANNON WITH TOOL 8');
  const { x, y } = cannon.position;
  const target = game.pointer && inYard(game.pointer) ? game.pointer :
    demolitionAim(game.world) ?? { x: game.job.index === 1 ? 560 : 719, y: FLOOR - 25 };
  const dx = target.x - x;
  const dy = target.y - y;
  const reach = Math.hypot(dx, dy);
  const angle = reach < 15 ? cannon.angle : Math.atan2(dy - Math.min(62, reach * reach / 5900), dx);
  Body.setAngle(cannon, angle);
  const vx = Math.cos(angle);
  const vy = Math.sin(angle);
  const origin = cannon.part.w / 2 + 20;
  const shot = addPart(game.world, 'shot', { x: x + vx * origin, y: y + vy * origin, w: 37, h: 37 });
  Body.setVelocity(shot, { x: vx * 36, y: vy * 36 });
  shot.part.fired = game.tick;
  game.projectile = shot;
  game.trail = [];
  game.job.shots++;
  game.lastFired = game.tick;
  burst(game.effects, x + vx * 34, y + vy * 34, 16, 'boom');
  game.audio.play('boom');
}

function inYard(point) {
  return inside(point, { x: 26, y: 105, w: 935, h: FLOOR - 104 });
}

function place(startPoint, endPoint) {
  if (game.phase !== 'play') return;
  const target = bodyAt(game.world, endPoint);
  if (Math.hypot(startPoint.x - endPoint.x, startPoint.y - endPoint.y) < 8) {
    if (target?.part.kind === 'tnt') return explode(target);
    if (target?.part.kind === 'cannon') {
      game.activeCannon = target;
      return note('CANNON SELECTED  /  AIM WITH MOUSE, FIRE WITH SPACE');
    }
  }
  const tool = TOOLS[game.tool];
  if (game.job.budget < tool.cost) return note('BUDGET SPENT  /  SALVAGE A PART');
  const placement = placementFor(tool, startPoint, endPoint, game.rotation, game.scale);
  const part = buildPart(game.world, tool, placement);
  if (!part) return note('ATTACH ROPE TO A PART AND DRAW TO A SECOND ANCHOR');
  if (part.part) part.part.cost = tool.cost;
  else part.cost = tool.cost;
  if (tool.id === 'cannon') game.activeCannon = part;
  game.job.budget -= tool.cost;
  game.job.placed++;
  game.audio.play(tool.id === 'steel' ? 'clink' : 'thud');
}

function erase(point) {
  if (!inYard(point)) return;
  const body = bodyAt(game.world, point);
  if (body?.part.built) {
    for (const joint of game.world.joints) {
      if (joint.built && [joint.constraint.bodyA, joint.constraint.bodyB].includes(body)) game.job.budget += joint.cost;
    }
    game.job.budget += body.part.cost;
    if (body === game.activeCannon) game.activeCannon = null;
    removePart(game.world, body);
    return;
  }
  for (const joint of game.world.joints) {
    if (!joint.built) continue;
    const [a, b] = jointPoints(joint);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    if (Math.hypot(point.x - a.x - t * dx, point.y - a.y - t * dy) < 10) {
      game.job.budget += joint.cost;
      removeJoint(game.world, joint);
      break;
    }
  }
}

function complete() {
  finishContract(game.job);
  game.completed.add(game.job.index);
  game.phase = 'done';
  canvas.dataset.phase = 'done';
  const p = game.job.crate?.position ?? { x: 739, y: 519 };
  burst(game.effects, p.x, p.y - 18, 29, 'success');
  game.audio.play('success');
  status.textContent = `Damage invoice. Total billed ${money(totalBill(billLines(game.job)))}.`;
}

function playPhase() {
  game.phase = 'play';
  canvas.dataset.phase = 'play';
}

const actions = {
  start,
  inYard,
  hit: point => game.buttons.find(box => inside(point, box)),
  select(i) { game.tool = i; game.rotation = 0; game.scale = 1; game.notice = ''; },
  place, erase, fire,
  pause() { game.paused = !game.paused; },
  mute() { game.audio.toggle(); },
  grid() { game.grid = !game.grid; },
  unlock() { game.audio.unlock(); },
  confirm() {
    if (game.phase === 'title') start(0);
    game.drag = null;
    game.phase = 'confirm';
  },
  resume: playPhase,
  clear() {
    for (const joint of [...game.world.joints]) {
      if (joint.built) {
        game.job.budget += joint.cost;
        removeJoint(game.world, joint);
      }
    }
    for (const body of [...game.world.parts]) {
      if (body.part.built || body.part.kind === 'shot') {
        game.job.budget += body.part.cost ?? 0;
        removePart(game.world, body);
      }
    }
    game.activeCannon = null;
    game.projectile = null;
    game.trail = [];
    playPhase();
    note('YARD CLEARED  /  SALVAGE CREDIT APPLIED');
  },
  invoice() {
    if (game.phase !== 'play' || game.job.index !== 2) return;
    if (!getProgress(game.world, game.job).ready) return note('PLACE A PART BEFORE FILING AN INVOICE');
    complete();
  },
  next() { start((game.job.index + 1) % 3); },
  restart() { start(game.job.index); },
  keep() {
    if (game.job.index === 2) game.job.result = null;
    playPhase();
  }
};

function simulate() {
  game.tick++;
  if (game.tick >= game.noticeUntil) game.notice = '';
  advanceEffects(game.effects);
  if (game.phase !== 'play' || game.paused) return;
  Engine.update(game.world.engine, STEP);
  for (const body of game.explosions) {
    game.explosions.delete(body);
    explode(body);
  }
  const before = totalBill(billLines(game.job));
  const dropped = recordDemolition(game.world, game.job);
  if (dropped.length) {
    const { x, y } = dropped[0].position;
    addPopup(game.effects, 'STRUCTURAL COLLAPSE', totalBill(billLines(game.job)) - before, x, y);
  }
  updateJoints(game.world, point => {
    burst(game.effects, point.x, point.y, 10, 'steel');
    game.audio.play('snap');
  });
  for (const body of [...game.world.parts]) {
    if (body.part.kind === 'shot' && game.tick - body.part.fired > 330) removePart(game.world, body);
  }
  if (game.projectile && game.world.parts.includes(game.projectile) && game.projectile.speed > 6) {
    game.trail.push({ ...game.projectile.position, tick: game.tick });
    if (game.trail.length > 24) game.trail.shift();
  }
  game.trail = game.trail.filter(point => game.tick - point.tick < 64);
  if (game.job.index === 1 && !game.job.result && getProgress(game.world, game.job).ready) {
    const crate = game.job.crate;
    Body.setVelocity(crate, { x: crate.velocity.x * .36, y: crate.velocity.y * .5 });
    Body.setAngularVelocity(crate, crate.angularVelocity * .4);
  }
  if (updateContract(game.world, game.job)) complete();
}

fitCanvas(canvas, view);
start(0, 'title');
game.frozen = stageShot(params.get('shot'), game, actions, simulate);
window.addEventListener('resize', () => fitCanvas(canvas, view));
connectInput(canvas, view, game, actions);

let previous = performance.now();
let elapsed = 0;
function frame(now) {
  elapsed += Math.max(0, Math.min(67, now - previous));
  previous = now;
  while (!game.frozen && elapsed >= STEP) {
    simulate();
    elapsed -= STEP;
  }
  if (reducedMotion.matches) game.effects.shake = 0;
  if (game.frozen) elapsed = 0;
  render(ctx, view, game, actions);
  requestAnimationFrame(frame);
}
render(ctx, view, game, actions);
canvas.dataset.ready = 'true';
requestAnimationFrame(frame);
