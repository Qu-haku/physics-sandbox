import { FLOOR, YARD } from './config.js';
import { createRandom } from './random.js';

const { Engine, Bodies, Composite } = window.Matter;

export function createWorld() {
  const engine = Engine.create({ positionIterations: 9, velocityIterations: 7, constraintIterations: 5 });
  const floor = Bodies.rectangle(640, FLOOR + 30, 1300, 60, { isStatic: true, friction: 0.36 });
  const wall = x => Bodies.rectangle(x, 360, 32, 760, { isStatic: true });
  Composite.add(engine.world, [floor, wall(8), wall(1272)]);
  return { engine, floor, parts: [], joints: [] };
}

function polygon(ctx, color, points) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.fill();
}

function container(ctx, x, y, w, h, color, mark) {
  ctx.fillStyle = '#543c32';
  ctx.fillRect(x + 4, y + 5, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#523c347f';
  for (let rib = x + 9; rib < x + w - 4; rib += 10) {
    ctx.beginPath();
    ctx.moveTo(rib, y + 5);
    ctx.lineTo(rib, y + h - 4);
    ctx.stroke();
  }
  ctx.fillStyle = '#f8cd945a';
  ctx.fillRect(x, y, w, 3);
  ctx.font = '700 10px monospace';
  ctx.fillText(mark, x + 12, y + 20);
}

function crane(ctx) {
  const metal = '#765347';
  ctx.strokeStyle = metal;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.rect(304, 257, 28, 343);
  ctx.moveTo(223, 271);
  ctx.lineTo(603, 271);
  ctx.lineTo(567, 253);
  ctx.lineTo(225, 253);
  ctx.closePath();
  for (let y = 272; y < 580; y += 22) {
    ctx.moveTo(304, y);
    ctx.lineTo(332, y + 22);
    ctx.lineTo(304, y + 22);
  }
  for (let x = 230; x < 565; x += 20) {
    ctx.moveTo(x, 271);
    ctx.lineTo(x + 10, 253);
    ctx.lineTo(x + 20, 271);
  }
  ctx.moveTo(244, 253);
  ctx.lineTo(318, 213);
  ctx.lineTo(520, 253);
  ctx.moveTo(318, 213);
  ctx.lineTo(318, 253);
  ctx.stroke();
  ctx.fillStyle = '#67483f';
  ctx.fillRect(274, 272, 52, 17);
  ctx.fillRect(334, 253, 28, 26);
  ctx.fillStyle = '#df9b60';
  ctx.fillRect(342, 258, 16, 12);
  ctx.strokeStyle = '#68493b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(545, 268);
  ctx.lineTo(545, 371);
  ctx.arc(550, 374, 5, Math.PI, Math.PI * 2, true);
  ctx.stroke();
}

export function paintYard() {
  const art = document.createElement('canvas');
  art.width = 1280;
  art.height = 800;
  const ctx = art.getContext('2d');
  const random = createRandom(467);
  const sky = ctx.createLinearGradient(0, 100, 0, FLOOR);
  sky.addColorStop(0, '#57454a');
  sky.addColorStop(.46, '#b87558');
  sky.addColorStop(.79, '#f1ab69');
  sky.addColorStop(1, '#e5a567');
  ctx.fillStyle = sky;
  ctx.fillRect(YARD.x, YARD.y, YARD.w, YARD.h);
  const glow = ctx.createRadialGradient(795, 332, 15, 795, 332, 245);
  glow.addColorStop(0, '#ffdd8dcc');
  glow.addColorStop(1, '#ffcb7d00');
  ctx.fillStyle = glow;
  ctx.fillRect(YARD.x, YARD.y, YARD.w, 510);
  ctx.fillStyle = '#ffda8a';
  ctx.beginPath();
  ctx.arc(795, 332, 81, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 25; i++) {
    const x = 30 + random() * 1180;
    const y = 150 + random() * 285;
    const w = 45 + random() * 150;
    polygon(ctx, i % 3 ? '#ffce9229' : '#784b4c28',
      [[x, y], [x + w * .35, y - 7], [x + w, y + 1], [x + w * .7, y + 4]]);
  }
  for (let layer = 0; layer < 3; layer++) {
    const ridge = [[24, 605]];
    for (let x = 24; x <= 1270; x += 32) {
      ridge.push([x, 504 + layer * 29 + Math.sin(x / (142 - 20 * layer)) * 20 + random() * 18]);
    }
    ridge.push([1270, 622]);
    polygon(ctx, ['#ab735f', '#946657', '#79584d'][layer], ridge);
  }
  crane(ctx);
  for (let x = 31; x < 1260; x += 29) {
    ctx.fillStyle = '#755047';
    ctx.fillRect(x, 565, 3, 52);
  }
  ctx.fillStyle = '#79584c';
  ctx.fillRect(24, 577, 1232, 2);
  ctx.fillRect(24, 596, 1232, 2);
  container(ctx, 46, 553, 128, 66, '#8a604c', 'CW / 14');
  container(ctx, 55, 504, 114, 49, '#ac7851', 'RIGGING');
  container(ctx, 173, 574, 96, 45, '#81756a', 'YARD SUPPLY');
  container(ctx, 1040, 556, 172, 64, '#6d6458', 'MATERIALS');
  container(ctx, 1098, 502, 132, 54, '#98634f', 'CW / 26');
  ctx.fillStyle = '#79513d';
  ctx.fillRect(24, FLOOR, 1232, 31);
  ctx.fillStyle = '#ebb57c';
  ctx.fillRect(24, FLOOR, 1232, 2);
  for (let i = 0; i < 920; i++) {
    ctx.fillStyle = i % 2 ? '#f1b77c32' : '#3d29284a';
    ctx.fillRect(25 + random() * 1228, FLOOR + 3 + random() * 26, 1 + random() * 5, 1);
  }
  for (let x = 28; x < 1260; x += 17) {
    ctx.fillStyle = '#372d2b65';
    ctx.fillRect(x, 634, 13, 2);
    ctx.fillRect(x + 4, 638, 13, 2);
  }
  return art;
}
