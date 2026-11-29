import { BUDGET, byId, FLOOR } from './config.js';
import { demolitionAim } from './contracts.js';
import { addJoint, addPart } from './parts.js';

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
  for (let row = 0; row < 7; row++) {
    for (const side of [-1, 1]) {
      addPart(game.world, 'block', { x: 719 + side * 33, y: FLOOR - 16 - row * 32, w: 63, h: 32 },
        { fixed: true, marked: row >= 4 });
    }
  }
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
  game.grid = true;
  game.drag = { x: 601, y: 337 };
  game.pointer = { x: 770, y: 415 };
  const built = game.world.parts.filter(body => body.part.built);
  game.job.budget = BUDGET - built.reduce((sum, body) => sum + byId[body.part.kind].cost, 0);
  game.job.placed = built.length;
}

function fireAtTower(game, actions) {
  actions.start(0);
  game.pointer = demolitionAim(game.world);
  actions.fire();
  game.hideGhost = true;
}

function stageCollapse(game, actions, simulate) {
  fireAtTower(game, actions);
  for (let i = 0; i < 46; i++) simulate();
}

function stageGoal(game, actions, simulate) {
  fireAtTower(game, actions);
  for (let i = 0; i < 360 && game.phase === 'play'; i++) simulate();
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

export function stageShot(name, game, actions, simulate) {
  if (name === 'start') stageTitle(game);
  else if (name === 'build') stageBuild(game, actions);
  else if (name === 'collapse') stageCollapse(game, actions, simulate);
  else if (name === 'goal' || name === 'demolition') stageGoal(game, actions, simulate);
  else if (name === 'free') stageFreeBuild(game, actions, simulate);
  else {
    stageTitle(game);
    return false;
  }
  return true;
}
