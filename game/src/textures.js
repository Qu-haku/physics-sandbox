const TAU = Math.PI * 2;

function disc(ctx, x, y, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
}

function nail(ctx, x, y) {
  disc(ctx, x + .5, y + .6, 2.55, '#1a2428');
  disc(ctx, x, y, 1.5, '#ead6af');
}

function timber(ctx, w, h) {
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  g.addColorStop(0, '#e9aa67');
  g.addColorStop(.3, '#ae693a');
  g.addColorStop(.65, '#c8894e');
  g.addColorStop(1, '#814727');
  ctx.fillStyle = g;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  for (let i = 1; i < 7; i++) {
    const y = (i / 7 - .5) * h;
    ctx.strokeStyle = i % 2 ? '#62361f67' : '#ffd99d55';
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 1, y);
    ctx.bezierCurveTo(-w * .2, y + 3, w * .05, y - 3, w / 2 - 1, y + Math.sin(i) * 1.7);
    ctx.stroke();
  }
  ctx.strokeStyle = '#643b28a0';
  ctx.beginPath();
  ctx.ellipse(w * .12, 0, Math.min(w / 8, 10), h * .13, -.04, 0, TAU);
  ctx.stroke();
  nail(ctx, -w / 2 + 5, 0);
  nail(ctx, w / 2 - 5, 0);
}

function girder(ctx, w, h) {
  ctx.fillStyle = '#475359';
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = '#a6bdbe';
  ctx.fillRect(-w / 2, -h / 2, w, 3);
  ctx.fillStyle = '#82999c';
  ctx.fillRect(-w / 2, h / 2 - 3, w, 3);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#192b3063' : '#c6d5ce41';
    ctx.fillRect(-w / 2 + 2 + i * 2, (i / 7 - .32) * h, Math.max(1, w - 11 - i * 3), .7);
  }
  for (let x = -w / 2 + 6; x < w / 2; x += Math.max(12, (w - 12) / 5)) nail(ctx, x, 0);
}

function wheel(ctx, radius, kind) {
  disc(ctx, 0, 0, radius, '#22292a');
  disc(ctx, 0, 0, radius * .84, '#3e4644');
  for (let i = 0; i < 18; i++) {
    ctx.save();
    ctx.rotate(i / 18 * TAU);
    ctx.fillStyle = '#666d63';
    ctx.fillRect(-radius * .1, -radius * .96, radius * .2, radius * .11);
    ctx.restore();
  }
  if (kind === 'wheel') {
    disc(ctx, 0, 0, radius * .61, '#7f9391');
    disc(ctx, 0, 0, radius * .49, '#384748');
    for (let spoke = 0; spoke < 5; spoke++) {
      const a = spoke * TAU / 5;
      nail(ctx, Math.cos(a) * radius * .38, Math.sin(a) * radius * .38);
    }
    disc(ctx, 0, 0, radius * .22, '#e9b363');
  } else {
    ctx.strokeStyle = kind === 'shot' ? '#d3aa69' : '#e88753';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * .4, radius * .82, .61, -.61, 2.55);
    ctx.stroke();
    disc(ctx, -radius * .27, -radius * .32, radius * .13, '#e2b97c');
  }
}

function crate(ctx, w, h) {
  ctx.fillStyle = '#714924';
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = '#e3a83e';
  ctx.fillRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6);
  ctx.strokeStyle = '#955721';
  ctx.strokeRect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12);
  ctx.fillStyle = '#664729';
  ctx.textAlign = 'center';
  ctx.font = `900 ${ Math.floor(w * .27) }px monospace`;
  ctx.fillText('UP ↑', 0, 4);
  ctx.fillRect(-w * .29, h * .23, w * .58, 2);
  for (const x of [-w / 2 + 5, w / 2 - 5]) {
    nail(ctx, x, -h / 2 + 5);
    nail(ctx, x, h / 2 - 5);
  }
}

function barrel(ctx, w, h, tick) {
  const s = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  s.addColorStop(0, '#732e2b');
  s.addColorStop(.45, '#e65e45');
  s.addColorStop(1, '#a3392d');
  ctx.fillStyle = s;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 3);
  ctx.fill();
  ctx.fillStyle = '#61302e';
  ctx.fillRect(-w / 2, -h * .34, w, 3);
  ctx.fillRect(-w / 2, h * .26, w, 3);
  ctx.fillStyle = '#ffdf97';
  ctx.font = `900 ${Math.round(w * .42)}px monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('TNT', 0, 5);
  ctx.strokeStyle = '#392828';
  ctx.beginPath();
  ctx.moveTo(0, -h / 2);
  ctx.quadraticCurveTo(0, -h / 2 - 8, 7, -h / 2 - 8);
  ctx.stroke();
  disc(ctx, 7, -h / 2 - 8, 2 + Math.sin(tick * .6), '#ffe6a0');
}

function cannon(ctx, w, h) {
  ctx.fillStyle = '#26343a';
  ctx.beginPath();
  ctx.moveTo(-w * .25, -h * .14);
  ctx.lineTo(w * .07, -h * .14);
  ctx.lineTo(w * .25, h * .74);
  ctx.lineTo(-w * .43, h * .74);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b58045';
  ctx.fillRect(-w * .48, h * .65, w * .76, h * .15);
  girder(ctx, w * .85, h * .57);
  ctx.fillStyle = '#344147';
  ctx.fillRect(w * .33, -h * .38, w * .19, h * .76);
  ctx.fillStyle = '#fbb949';
  ctx.fillRect(w * .32, -h * .38, w * .07, h * .76);
  disc(ctx, -w * .23, 0, h * .19, '#6b7d7c');
  nail(ctx, -w * .23, 0);
}

export function drawPart(ctx, kind, x, y, w, h, angle = 0, marked = false, tick = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.lineWidth = 1;
  if (kind === 'wood' || kind === 'plank') timber(ctx, w, h);
  if (kind === 'steel') girder(ctx, w, h);
  if (['wheel', 'rubber', 'shot'].includes(kind)) wheel(ctx, w / 2, kind);
  if (kind === 'crate') crate(ctx, w, h);
  if (kind === 'tnt') barrel(ctx, w, h, tick);
  if (kind === 'cannon') cannon(ctx, w, h);
  if (kind === 'rope') {
    ctx.strokeStyle = '#523d36';
    ctx.lineWidth = h;
    ctx.beginPath();
    ctx.moveTo(-w / 2, 0);
    ctx.quadraticCurveTo(0, h * 1.6, w / 2, 0);
    ctx.stroke();
    ctx.strokeStyle = '#ebe0aa';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([3, 3]);
    ctx.stroke();
  }
  if (kind === 'block') {
    timber(ctx, w, h);
    if (marked) {
      ctx.fillStyle = '#a83f33';
      ctx.fillRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6);
      ctx.strokeStyle = '#ff946c';
      ctx.strokeRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8);
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(-6, -6);
      ctx.lineTo(6, 6);
      ctx.moveTo(6, -6);
      ctx.lineTo(-6, 6);
      ctx.stroke();
    }
  }
  ctx.restore();
}
