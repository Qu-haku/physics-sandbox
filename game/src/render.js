import { AMBER, CUT_LINE, FLOOR, GOAL, GREEN, HEIGHT, INK, PAPER, RED, TOOLS, WIDTH, YARD } from './config.js';
import { CONTRACTS, getProgress } from './contracts.js';
import { drawEffects } from './effects.js';
import { endsOf, jointPoints, placementFor } from './parts.js';
import { drawPart } from './textures.js';

const LIGHT = '#fff1d1';
const MUTED = '#b8bab0';
const RULE = '#53605e';
const DISPLAY = 'Impact, "Liberation Sans Narrow", sans-serif';
const MONO = '"DejaVu Sans Mono", monospace';

function rect(ctx, x, y, w, h, fill, edge) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + .5, y + .5, w - 1, h - 1);
  }
}

function type(ctx, value, x, y, size = 13, color = PAPER, weight = 600, family = MONO, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(value, x, y);
}

function line(ctx, x, y, px, py, color, width = 1, dash = []) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(px, py);
  ctx.stroke();
  ctx.setLineDash([]);
}

function button(ctx, game, run, x, y, w, h, label, primary = false) {
  const hover = game.pointer && inside(game.pointer, { x, y, w, h });
  rect(ctx, x, y, w, h, primary ? (hover ? '#ffda80' : AMBER) : (hover ? '#465151' : '#293538'), primary ? null : RULE);
  type(ctx, label, x + w / 2, y + h / 2 + 5, 13, primary ? INK : LIGHT, 800, MONO, 'center');
  if (run) game.buttons.push({ x, y, w, h, run });
}

export function inside(point, box) {
  return point.x >= box.x && point.y >= box.y && point.x < box.x + box.w && point.y < box.y + box.h;
}

function hazards(ctx, x, y, w) {
  rect(ctx, x, y, w, 7, AMBER);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, 7);
  ctx.clip();
  for (let i = -8; i < w + 8; i += 16) line(ctx, x + i, y + 9, x + i + 9, y - 2, INK, 6);
  ctx.restore();
}

function drawYard(ctx, game) {
  const { world, job, effects } = game;
  ctx.save();
  ctx.beginPath();
  ctx.rect(YARD.x, YARD.y, YARD.w, YARD.h);
  ctx.clip();
  ctx.translate(Math.sin(game.tick * 2.5) * effects.shake, Math.cos(game.tick * 2) * effects.shake * .63);
  ctx.drawImage(game.art, 0, 0);
  if (game.grid && game.phase !== 'title') {
    for (let x = 64; x < 1256; x += 32) line(ctx, x, 100, x, FLOOR, '#fde4a729');
    for (let y = FLOOR; y > 120; y -= 32) line(ctx, 24, y, 1256, y, '#fde4a729');
  }
  if (job.index === 0 && game.phase !== 'title') {
    line(ctx, 428, CUT_LINE, 955, CUT_LINE, '#662e2c', 3, [11, 8]);
    line(ctx, 428, CUT_LINE, 955, CUT_LINE, '#ff8b6c', 1.4, [11, 8]);
    rect(ctx, 428, CUT_LINE - 24, 107, 22, '#512e2b');
    type(ctx, '↓ CUT LINE', 437, CUT_LINE - 9, 12, '#ffc0a1');
  }
  if (job.index === 1) {
    rect(ctx, GOAL.x, GOAL.y, GOAL.w, GOAL.h, '#20432477', GREEN);
    for (let x = GOAL.x + 4; x < GOAL.x + GOAL.w - 8; x += 13) {
      line(ctx, x, FLOOR - 2, x + 7, FLOOR - 11, GREEN, 2);
    }
    rect(ctx, GOAL.x, GOAL.y, GOAL.w, 23, '#263b2d');
    type(ctx, '▼ DELIVERY BAY', GOAL.x + 12, GOAL.y + 16, 12, GREEN);
  }
  for (const body of world.parts) {
    const { x, y } = body.position;
    const { w, h, kind } = body.part;
    ctx.fillStyle = '#3b2a2a4a';
    ctx.beginPath();
    ctx.ellipse(x + (FLOOR - y) * .21, FLOOR - 2, Math.max(6, w * .55), 3, 0, 0, Math.PI * 2);
    ctx.fill();
    drawPart(ctx, kind, x, y, w, h, body.angle, body.part.marked, game.tick);
  }
  for (const joint of world.joints) {
    const [a, b] = jointPoints(joint);
    const color = joint.strain > .51 ? RED : joint.rope ? PAPER : '#ffe2a9';
    if (joint.rope) {
      const slack = Math.max(0, joint.constraint.length - Math.hypot(a.x - b.x, a.y - b.y));
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + slack * .34, b.x, b.y);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#51382d';
      ctx.stroke();
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = color;
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      rect(ctx, a.x - 2.5, a.y - 2.5, 5, 5, color, INK);
    }
  }
  if (game.trail.length > 1) {
    for (let i = 1; i < game.trail.length; i++) {
      const a = game.trail[i - 1];
      const b = game.trail[i];
      line(ctx, a.x, a.y, b.x, b.y, `rgba(255,224,149,${i / game.trail.length * .55})`, i / game.trail.length * 4);
    }
  }
  drawEffects(ctx, effects);
  if (effects.flash > .02) rect(ctx, 24, 100, 1232, 553, `rgba(255,211,145,${effects.flash * .23})`);
  ctx.restore();
  ctx.strokeStyle = '#cf9f6c';
  ctx.strokeRect(24.5, 100.5, 1231, 552);
}

function cross(ctx, x, y, color) {
  line(ctx, x - 8, y, x + 8, y, color);
  line(ctx, x, y - 8, x, y + 8, color);
}

function drawGhost(ctx, game, actions) {
  const point = game.pointer;
  if (!point || !actions.inYard(point) || game.phase !== 'play' || game.hideGhost) return;
  const tool = TOOLS[game.tool];
  const p = placementFor(tool, game.drag ?? point, point, game.rotation, game.scale);
  const color = game.job.budget >= tool.cost ? LIGHT : RED;
  ctx.save();
  ctx.beginPath();
  ctx.rect(24, 101, 936, FLOOR - 101);
  ctx.clip();
  if (tool.id !== 'cannon' && !game.drag) {
    const cannon = game.world.parts.filter(body => body.part.kind === 'cannon').at(-1);
    if (cannon) line(ctx, cannon.position.x, cannon.position.y, point.x, point.y, '#fff0c47a', 1, [3, 9]);
  }
  ctx.globalAlpha = .55;
  drawPart(ctx, tool.id, p.x, p.y, p.w, p.h, p.angle, false, game.tick);
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  ctx.strokeStyle = color;
  ctx.setLineDash([5, 4]);
  if (tool.round) {
    ctx.beginPath();
    ctx.arc(0, 0, p.w / 2 + 3, 0, Math.PI * 2);
    ctx.stroke();
  } else ctx.strokeRect(-p.w / 2 - 3, -p.h / 2 - 3, p.w + 6, p.h + 6);
  ctx.restore();
  for (const end of tool.long ? endsOf(p) : [p]) cross(ctx, end.x, end.y, color);
  const x = Math.min(841, Math.max(31, p.x + 13));
  const y = Math.max(139, p.y - 26);
  rect(ctx, x, y - 14, 107, 21, '#293433');
  type(ctx, `${Math.round(p.w)} PX  /  $${tool.cost}`, x + 7, y + 1, 11, color);
  ctx.restore();
}

function masthead(ctx, game) {
  rect(ctx, 24, 22, 43, 44, AMBER);
  line(ctx, 34, 35, 55, 35, INK, 4);
  line(ctx, 44, 34, 44, 54, INK, 4);
  line(ctx, 33, 54, 55, 54, INK, 4);
  type(ctx, 'CRUMBLEWORKS', 79, 54, 35, LIGHT, 950, DISPLAY);
  type(ctx, 'BUILD IT. BREAK IT. BILL IT.', 81, 73, 10, AMBER);
  line(ctx, 24, 86, 1256, 86, RULE);
  const built = game.world.parts.filter(body => body.part.built).length + game.world.joints.filter(joint => joint.built).length;
  const stats = [
    [423, 'BUILD BUDGET', `$${game.job.budget}`],
    [564, 'LIVE PARTS', String(built)],
    [687, 'CANNON SHOTS', game.job.index === 0 ? `${game.job.shots} / 3` : String(game.job.shots)]
  ];
  for (const [x, label, value] of stats) {
    line(ctx, x - 15, 27, x - 15, 70, RULE);
    type(ctx, label, x, 39, 11, MUTED);
    type(ctx, value, x, 68, 27, PAPER, 800);
  }
  line(ctx, 834, 27, 834, 70, RULE);
  type(ctx, 'IMPACT LOAD', 852, 39, 11, MUTED);
  for (let i = 0; i < 15; i++) {
    rect(ctx, 852 + i * 16, 51, 12, 15, i / 15 < game.effects.meter ? i > 10 ? RED : AMBER : '#354246');
  }
  type(ctx, `PEAK ${Math.round(game.effects.peak * 100)}%`, 1255, 64, 13, AMBER, 700, MONO, 'right');
}

function panel(ctx, game, actions) {
  const x = 975;
  rect(ctx, x + 3, 123, 262, 379, '#30272460');
  rect(ctx, x, 119, 262, 379, '#202c2e', '#c0a779');
  hazards(ctx, x, 119, 262);
  type(ctx, 'CONTRACT BOARD', x + 16, 152, 14, AMBER, 800);
  for (let i = 0; i < CONTRACTS.length; i++) {
    const info = CONTRACTS[i];
    const y = 165 + i * 39;
    const current = game.job.index === i;
    const hover = game.pointer && inside(game.pointer, { x: x + 13, y, w: 236, h: 34 });
    rect(ctx, x + 13, y, 236, 34, current ? PAPER : hover ? '#435052' : '#2e3b3d');
    rect(ctx, x + 19, y + 6, 22, 22, current ? INK : '#202c2e');
    type(ctx, info.code, x + 30, y + 21, 12, current ? PAPER : MUTED, 800, MONO, 'center');
    type(ctx, info.name.toUpperCase(), x + 52, y + 22, 15, current ? INK : LIGHT, 900, DISPLAY);
    type(ctx, game.completed.has(i) ? '✓' : current ? '●' : '›', x + 236, y + 22, 14, current ? INK : AMBER, 700, MONO, 'right');
    game.buttons.push({ x: x + 13, y, w: 236, h: 34, run: () => actions.start(i) });
  }
  line(ctx, x + 14, 289, x + 248, 289, RULE);
  const job = CONTRACTS[game.job.index];
  job.brief.forEach((text, i) => type(ctx, text, x + 16, 312 + 19 * i, 13, LIGHT));
  const progress = getProgress(game.world, game.job);
  type(ctx, progress.label, x + 16, 361, 12, game.job.index === 1 ? GREEN : AMBER);
  rect(ctx, x + 16, 371, 230, 5, '#435052');
  rect(ctx, x + 16, 371, 230 * progress.value, 5, game.job.index === 1 ? GREEN : AMBER);
  type(ctx, job.hint, x + 16, 395, 11, MUTED);
  if (game.job.index === 2) button(ctx, game, actions.invoice, x + 16, 412, 230, 35, 'FILE INVOICE ↵', true);
  else {
    button(ctx, game, actions.fire, x + 16, 412, 140, 35, 'FIRE · SPACE', true);
    button(ctx, game, actions.restart, x + 163, 412, 83, 35, 'RETRY');
  }
  button(ctx, game, actions.pause, x + 16, 455, 73, 28, game.paused ? 'RUN P' : 'PAUSE P');
  button(ctx, game, actions.grid, x + 95, 455, 69, 28, game.grid ? 'GRID ✓' : 'GRID G');
  button(ctx, game, actions.mute, x + 170, 455, 76, 28, game.audio.muted ? 'QUIET M' : 'SOUND M');
}

function toolbar(ctx, game, actions) {
  type(ctx, 'PARTS RACK', 24, 676, 12, AMBER, 800);
  type(ctx, 'DRAG TO SPAN   ·   R ROTATE   ·   SCROLL SIZE   ·   RIGHT CLICK / DEL ERASE',
    167, 676, 12, MUTED);
  button(ctx, game, actions.confirm, 1105, 658, 151, 26, 'CLEAR YARD C');
  for (const [i, tool] of TOOLS.entries()) {
    const x = 24 + i * 155;
    const y = 689;
    const active = i === game.tool;
    const hover = game.pointer && inside(game.pointer, { x, y, w: 147, h: 73 });
    rect(ctx, x, y, 147, 73, active ? '#483b29' : hover ? '#374449' : '#263337', active ? AMBER : RULE);
    if (active) rect(ctx, x, y, 147, 3, AMBER);
    rect(ctx, x + 9, y + 9, 22, 21, active ? AMBER : '#172125');
    type(ctx, (i + 1).toString(), x + 20, y + 24, 13, active ? INK : PAPER, 800, MONO, 'center');
    const scale = tool.long ? Math.min(.73, 60 / tool.w) : .75;
    drawPart(ctx, tool.id, x + 87, y + 28, tool.w * scale, tool.h * scale, tool.long ? -.17 : 0, false, game.tick);
    type(ctx, tool.name.toUpperCase(), x + 10, y + 61, 17, active ? AMBER : LIGHT, 900, DISPLAY);
    type(ctx, `$${tool.cost}`, x + 138, y + 60, 12, MUTED, 600, MONO, 'right');
    game.buttons.push({ x, y, w: 147, h: 73, run: () => {
      if (game.phase === 'title') actions.start(0);
      actions.select(i);
    } });
  }
  const tool = TOOLS[game.tool];
  type(ctx, game.notice || `SELECTED  /  ${tool.name.toUpperCase()}    ·    ${Math.round(game.scale * 100)}% SCALE`,
    24, 786, 11, game.notice ? AMBER : MUTED);
  type(ctx, game.paused ? 'SIMULATION PAUSED' : '●  SIMULATION LIVE', 1255, 786, 11, game.paused ? AMBER : GREEN, 700, MONO, 'right');
}

function title(ctx, game, actions) {
  const tint = ctx.createLinearGradient(24, 0, 1120, 0);
  tint.addColorStop(0, '#171e23f5');
  tint.addColorStop(.46, '#251f22ba');
  tint.addColorStop(1, '#32212400');
  rect(ctx, 25, 101, 1230, 551, tint);
  hazards(ctx, 68, 177, 100);
  type(ctx, 'CRUMBLE', 61, 291, 120, LIGHT, 950, DISPLAY);
  type(ctx, 'WORKS', 61, 397, 120, AMBER, 950, DISPLAY);
  line(ctx, 69, 415, 520, 415, '#d7aa70');
  type(ctx, 'Build it. Break it. Bill it.', 70, 456, 32, LIGHT, 900, DISPLAY);
  button(ctx, game, () => actions.start(0), 69, 491, 247, 56, 'CLICK TO BUILD   →', true);
  type(ctx, 'OR PRESS ENTER', 70, 569, 12, PAPER);
  rect(ctx, 25, 605, 1230, 47, '#1a2224e9');
  type(ctx, '1–8  SELECT PART     DRAG  BUILD     R  ROTATE     SCROLL  SIZE     SPACE  FIRE     P  PAUSE     M  MUTE',
    68, 634, 13, LIGHT);
}

function overlay(ctx, game, actions) {
  if (!['done', 'confirm'].includes(game.phase)) return;
  game.buttons.length = 0;
  rect(ctx, 25, 101, 1230, 551, '#18212440');
  const x = 106;
  const y = 222;
  rect(ctx, x + 8, y + 8, 559, 310, '#171e2397');
  rect(ctx, x, y, 559, 310, PAPER, '#fff0cd');
  hazards(ctx, x, y, 559);
  if (game.phase === 'confirm') {
    type(ctx, 'CLEAR PLAYER PARTS?', x + 26, y + 91, 45, INK, 950, DISPLAY);
    type(ctx, 'Salvage your builds and recover their cost.', x + 27, y + 137, 15, INK);
    button(ctx, game, actions.clear, x + 27, y + 210, 229, 48, 'CLEAR YARD ↵', true);
    button(ctx, game, actions.resume, x + 267, y + 210, 261, 48, 'CANCEL ESC');
    return;
  }
  const { result } = game.job;
  type(ctx, `JOB ${CONTRACTS[game.job.index].code} / ${CONTRACTS[game.job.index].name.toUpperCase()}`, x + 26, y + 40, 13, '#685232', 800);
  type(ctx, 'CONTRACT COMPLETE', x + 24, y + 101, 40, INK, 950, DISPLAY);
  line(ctx, x + 26, y + 119, x + 530, y + 119, '#9c875f');
  const values = [['SCORE', result.score], ['PARTS USED', result.parts], ['SHOTS USED', result.shots]];
  values.forEach(([label, value], i) => {
    type(ctx, label, x + 26 + i * 171, y + 146, 12, '#654e32');
    type(ctx, String(value), x + 24 + i * 171, y + 188, 39, INK, 900);
  });
  button(ctx, game, actions.next, x + 26, y + 213, 244, 45, 'NEXT CONTRACT ↵', true);
  button(ctx, game, actions.keep, x + 282, y + 213, 249, 45, 'KEEP BUILDING ESC');
  type(ctx, 'RESTART JOB / BACKSPACE', x + 26, y + 287, 11, '#654e32');
  line(ctx, x + 26, y + 290, x + 184, y + 290, '#9c875f');
  game.buttons.push({ x: x + 24, y: y + 272, w: 203, h: 22, run: actions.restart });
}

export function render(ctx, view, game, actions) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  rect(ctx, 0, 0, ctx.canvas.width, ctx.canvas.height, '#182024');
  ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
  rect(ctx, 0, 0, WIDTH, HEIGHT, INK);
  game.buttons.length = 0;
  drawYard(ctx, game);
  drawGhost(ctx, game, actions);
  masthead(ctx, game);
  if (game.phase === 'title') title(ctx, game, actions);
  else panel(ctx, game, actions);
  toolbar(ctx, game, actions);
  overlay(ctx, game, actions);
}
