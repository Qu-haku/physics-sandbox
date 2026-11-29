import { FLOOR } from './config.js';
import { advanceEffects, burst } from './effects.js';
import { addJoint, addPart } from './parts.js';

const { Body } = window.Matter;

function span(world, kind, x, y, endX, endY, h, fixed = true) {
  return addPart(world, kind, {
    x: (x + endX) / 2, y: (y + endY) / 2,
    w: Math.hypot(endX - x, endY - y), h,
    angle: Math.atan2(endY - y, endX - x)
  }, { fixed, built: true });
}

function frame(world, x, top, width, bottom) {
  span(world, 'steel', x, bottom, x + 25, top, 17);
  span(world, 'steel', x + width, bottom, x + width - 25, top, 17);
  span(world, 'wood', x + 11, bottom - 65, x + width - 20, top + 28, 14);
  span(world, 'steel', x - 2, top, x + width + 4, top, 23);
}

function rig(world, towerX, top, ball, fixed = true) {
  frame(world, towerX, top, 122, FLOOR - 3);
  span(world, 'steel', towerX + 80, top, towerX + 299, top, 22);
  span(world, 'wood', towerX + 108, top + 103, towerX + 237, top, 16);
  const weight = addPart(world, 'shot', { ...ball, w: 65, h: 65, angle: -.42 }, { fixed, built: true });
  weight.part.fired = 0;
  addJoint(world, null, weight, { x: towerX + 260, y: top + 6 }, ball, true,
    Math.hypot(towerX + 260 - ball.x, top + 6 - ball.y));
  return weight;
}

function stageTitle(game) {
  rig(game.world, 563, 255, { x: 922, y: 407 });
  addPart(game.world, 'tnt', { x: 862, y: 597 }, { fixed: true });
  addPart(game.world, 'tnt', { x: 896, y: 597 }, { fixed: true });
}

function stageBuild(game, actions) {
  actions.start(1);
  frame(game.world, 327, 409, 130, FLOOR - 3);
  frame(game.world, 583, 409, 130, FLOOR - 3);
  span(game.world, 'wood', 274, 416, 533, 416, 18);
  span(game.world, 'wood', 521, 416, 685, 416, 18);
  span(game.world, 'wood', 286, 414, 426, 337, 17);
  span(game.world, 'steel', 426, 337, 601, 337, 17);
  span(game.world, 'wood', 426, 337, 514, 414, 15);
  span(game.world, 'wood', 514, 414, 601, 337, 15);
  addPart(game.world, 'wheel', { x: 528, y: 597 }, { fixed: true, built: true });
  game.grid = true;
  game.drag = { x: 601, y: 337 };
  game.pointer = { x: 770, y: 415 };
  game.job.budget = 116;
  game.job.placed = game.world.parts.filter(body => body.part.built).length;
}

function stageCollapse(game, actions, simulate) {
  actions.start(0);
  const world = game.world;
  const ball = rig(world, 364, 257, { x: 651, y: 496 }, false);
  Body.setVelocity(ball, { x: 31, y: -2 });
  game.projectile = ball;
  game.job.budget = 186;
  game.job.placed = 8;
  game.job.shots = 1;
  for (let i = 0; i < 7; i++) simulate();
  const marked = world.parts.filter(body => body.part.marked);
  marked.forEach((body, i) => {
    const random = game.effects.random;
    Body.setPosition(body, {
      x: 724 + i * 27 + random() * 25,
      y: [468, 400, 436, 334, 365, 290][i] + random() * 13
    });
    Body.setAngle(body, [.48, -.54, .66, 1.03, -.33, .41][i]);
  });
  for (const [x, y, force] of [[690, 494, 39], [736, 540, 27], [815, 580, 19], [665, 610, 15]]) {
    burst(game.effects, x, y, force, 'boom');
    for (let i = 0; i < 4; i++) advanceEffects(game.effects);
  }
  for (const [x, y, w, a] of [[838, 493, 78, .69], [757, 448, 96, -.5], [788, 369, 66, .62], [698, 324, 53, -.83]]) {
    addPart(world, 'wood', { x, y, w, h: 11, angle: a }, { fixed: true, built: true });
  }
  const meters = game.effects;
  meters.meter = .93;
  meters.peak = 1;
  meters.shake = 0;
}

function stageGoal(game, actions, simulate, complete) {
  actions.start(1);
  frame(game.world, 464, 470, 132, FLOOR - 3);
  span(game.world, 'wood', 463, 470, 746, 593, 19);
  span(game.world, 'steel', 729, 588, 791, 619, 13);
  Body.setPosition(game.job.crate, { x: 872, y: FLOOR - 28 });
  Body.setAngle(game.job.crate, -.07);
  game.job.budget = 244;
  game.job.placed = 6;
  game.job.shots = 1;
  game.job.chaos = 18;
  complete();
  for (let i = 0; i < 10; i++) simulate();
}

function stageDemolitionDone(game, actions, simulate) {
  actions.start(0);
  game.pointer = { x: 716, y: 605 };
  actions.fire();
  for (let i = 0; i < 175 && game.phase === 'play'; i++) simulate();
}

function stageFreeBuild(game, actions, simulate) {
  actions.start(2);
  actions.select(1);
  actions.place({ x: 458, y: 618 }, { x: 685, y: 511 });
  actions.select(4);
  actions.place({ x: 675, y: 412 }, { x: 675, y: 412 });
  for (let i = 0; i < 43; i++) simulate();
  actions.invoice();
}

export function stageShot(name, game, actions, simulate, complete) {
  if (name === 'start') stageTitle(game);
  else if (name === 'build') stageBuild(game, actions);
  else if (name === 'collapse') stageCollapse(game, actions, simulate);
  else if (name === 'goal') stageGoal(game, actions, simulate, complete);
  else if (name === 'demolition') stageDemolitionDone(game, actions, simulate);
  else if (name === 'free') stageFreeBuild(game, actions, simulate);
  else {
    stageTitle(game);
    return false;
  }
  return true;
}
