import { BUDGET, byId, FLOOR } from './config.js';
import { demolitionAim } from './contracts.js';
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
  const width = 122;
  const bottom = FLOOR - 3;
  const braceY = top + 103;
  const braceX = towerX + width - 25 * (bottom - braceY) / (bottom - top);
  frame(world, towerX, top, width, bottom);
  span(world, 'steel', towerX + 80, top, towerX + 299, top, 22);
  span(world, 'wood', fixed ? towerX + 108 : braceX, braceY, towerX + 237, top, 16);
  const weight = addPart(world, fixed ? 'shot' : 'rubber', { ...ball, w: 65, h: 65, angle: -.42 }, { fixed, built: true });
  if (fixed) weight.part.fired = 0;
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

function stageBuild(game, actions, simulate) {
  actions.start(1);
  const { world, job } = game;
  span(world, 'wood', 407, 483, 532, 528, 16);
  span(world, 'wood', 532, 528, 657, 573, 16);
  span(world, 'wood', 657, 573, 778, 616, 16);
  for (const [x, top] of [[414, 490], [476, 511], [538, 534], [600, 557], [662, 580]]) {
    span(world, 'steel', x, top, x, FLOOR - 5, 17);
  }
  span(world, 'steel', 402, 610, 667, 610, 17);
  span(world, 'steel', 662, 614, 743, 614, 17);
  span(world, 'wood', 414, 598, 476, 519, 14);
  span(world, 'wood', 476, 598, 538, 543, 14);
  span(world, 'wood', 538, 598, 600, 565, 14);
  span(world, 'wood', 600, 598, 662, 586, 14);
  Body.setPosition(job.crate, { x: 671, y: 538 });
  Body.setAngle(job.crate, .345);
  Body.setVelocity(job.crate, { x: 9, y: 3.2 });
  for (let i = 0; i < 8; i++) simulate();
  game.grid = true;
  game.drag = { x: 270, y: 434 };
  game.pointer = { x: 407, y: 483 };
  const built = world.parts.filter(body => body.part.built);
  job.budget = BUDGET - built.reduce((sum, body) => sum + byId[body.part.kind].cost, 0);
  job.placed = built.length;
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
  game.showcaseAction = true;
}

function stageGoal(game, actions, simulate) {
  fireAtTower(game, actions);
  for (let i = 0; i < 360 && game.phase === 'play'; i++) simulate();
}

function stageFreeBuild(game, actions, simulate) {
  actions.start(2);
  const { world, job } = game;
  const ball = rig(world, 360, 285, { x: 521, y: 530 }, false);
  const deck = addPart(world, 'steel', { x: 765, y: 575, w: 164, h: 18 }, { built: true });
  for (const x of [709, 819]) {
    const wheel = addPart(world, 'wheel', { x, y: FLOOR - 21.5 }, { built: true });
    const axle = { x, y: wheel.position.y };
    addJoint(world, deck, wheel, axle, axle);
  }
  for (let row = 0; row < 4; row++) {
    addPart(world, 'block', { x: 755, y: 552 - row * 29, w: 52, h: 29 }, { built: true });
  }
  addPart(world, 'tnt', { x: 817, y: 545 }, { built: true });
  const built = world.parts.filter(body => body.part.built);
  job.budget = BUDGET - built.reduce((sum, body) => sum + (byId[body.part.kind]?.cost ?? 0), 0);
  job.placed = built.length;
  Body.setVelocity(ball, { x: 10, y: 5 });
  actions.select(5);
  game.hideGhost = true;
  for (let i = 0; i < 32; i++) simulate();
  game.showcaseAction = true;
}

export function stageShot(name, game, actions, simulate) {
  if (name === 'start') stageTitle(game);
  else if (name === 'build') stageBuild(game, actions, simulate);
  else if (name === 'collapse') stageCollapse(game, actions, simulate);
  else if (name === 'goal' || name === 'demolition') stageGoal(game, actions, simulate);
  else if (name === 'free') stageFreeBuild(game, actions, simulate);
  else {
    stageTitle(game);
    return false;
  }
  return true;
}
