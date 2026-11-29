import { AMBER, FLOOR, GREEN, PAPER, RED } from './config.js';
import { money } from './contracts.js';

export function createEffects(random) {
  return { particles: [], waves: [], popups: [], meter: 0, peak: 0, shake: 0, flash: 0, random };
}

export function addPopup(effects, label, amount, x, y) {
  const last = effects.popups.find(popup => popup.label === label && popup.age < 22);
  if (last) {
    last.amount += amount;
    last.age = 0;
    return;
  }
  effects.popups.push({ label, amount, x, y, age: 0 });
  if (effects.popups.length > 4) effects.popups.shift();
}

export function drawPopups(ctx, effects, maxY) {
  ctx.save();
  ctx.font = '700 13px "DejaVu Sans Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const positions = [];
  for (const popup of effects.popups) {
    const value = '+' + money(popup.amount);
    const label = '  ' + popup.label;
    const width = Math.ceil(ctx.measureText(value + label).width) + 20;
    const x = Math.max(32, Math.min(953 - width, popup.x - width - 12));
    let y = Math.max(220, Math.min(maxY, popup.y - 30 - popup.age * .58));
    while (positions.some(position => Math.abs(position - y) < 29)) y -= 29;
    positions.push(y);
    ctx.globalAlpha = Math.min(1, (90 - popup.age) / 20);
    ctx.fillStyle = '#1c262ad9';
    ctx.fillRect(x, y, width, 24);
    ctx.fillStyle = AMBER;
    ctx.fillRect(x, y, 2, 24);
    ctx.fillText(value, x + 10, y + 12);
    ctx.fillStyle = PAPER;
    ctx.fillText(label, x + 10 + ctx.measureText(value).width, y + 12);
  }
  ctx.restore();
}

export function burst(effects, x, y, force, material = 'wood') {
  const random = effects.random;
  const blast = material === 'blast';
  const fire = blast || material === 'boom';
  for (let i = 0; i < Math.min(100, 9 + force * 2.1); i++) {
    const angleRoll = random();
    const speedRoll = random();
    const angle = angleRoll * Math.PI * 2;
    const speed = 1 + speedRoll * force * .31;
    const dust = i % 3 === 0 && material !== 'success';
    const spark = !dust && (material === 'steel' || fire) && i % 2 === 0;
    const smoke = blast && dust && i % 6 === 0;
    const flame = blast && !dust && i % 5 === 0;
    const ttl = dust ? (smoke ? 203 : 38) + random() * 28 :
      (blast ? 42 : 14) + random() * (material === 'success' ? 74 : 34);
    effects.particles.push({
      x, y: smoke || flame ? y + (angleRoll - .5) * 20 : y,
      vx: Math.cos(angle) * speed * (flame ? .09 : 1),
      vy: smoke || flame ? -.6 - speedRoll * 2.4 : Math.sin(angle) * speed - 1.8,
      ttl, max: ttl, dust, smoke, flame, spark, angle, size: dust ? 8 + random() * 22 : 2 + random() * 7,
      color: blast ? (i % 4 < 2 ? '#fff2cb' : '#ff9a38') :
        (material === 'success' ? [GREEN, PAPER, AMBER, '#fff'] :
        fire ? ['#fff6c1', AMBER, RED, '#79534a'] :
          ['#ffe3ab', '#c88650', '#613e2d', AMBER])[i % 4]
    });
  }
  if (force > 12 && material !== 'success') effects.waves.push({ x, y, age: 0, force });
  if (material !== 'success') {
    effects.meter = Math.max(effects.meter, Math.min(1, force / 33));
    effects.peak = Math.max(effects.peak, effects.meter);
    effects.shake = Math.max(effects.shake, Math.min(11, force / 4));
    effects.flash = Math.max(effects.flash, Math.min(.36, force / 160));
  }
  if (effects.particles.length > 650) {
    let discard = effects.particles.length - 650;
    effects.particles = effects.particles.filter(particle => particle.smoke || particle.flame || discard-- <= 0).slice(-650);
  }
}

export function advanceEffects(effects) {
  for (const particle of effects.particles) {
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.vx *= particle.dust ? .91 : .988;
    particle.vy += particle.smoke || particle.flame ? 0 : particle.dust ? -.025 : .19;
    if (!particle.dust && particle.y > FLOOR) {
      particle.y = FLOOR;
      particle.vy *= -.33;
      particle.vx *= .78;
    }
    particle.angle += .13;
    particle.ttl--;
  }
  effects.particles = effects.particles.filter(particle => particle.ttl > 0);
  effects.waves = effects.waves.filter(wave => ++wave.age < 25);
  effects.popups = effects.popups.filter(popup => ++popup.age < 90);
  effects.meter *= .954;
  effects.shake *= .83;
  effects.flash *= .65;
}

export function drawEffects(ctx, effects) {
  for (const wave of effects.waves) {
    ctx.globalAlpha = (1 - wave.age / 25) * .75;
    ctx.strokeStyle = '#ffe9b9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(wave.x, wave.y, 5 + wave.age * (2 + wave.force / 16), 4 + wave.age * 2.4, -.22, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const particle of effects.particles) {
    const fade = particle.ttl / particle.max;
    const { x, y, vx, vy, size } = particle;
    if (particle.dust) {
      const r = size * (1.52 - fade * .65);
      const cloud = ctx.createRadialGradient(x, y, 0, x, y, r);
      cloud.addColorStop(0, particle.smoke ? '#22252be0' : 'rgba(236,176,119,.65)');
      cloud.addColorStop(.55, particle.smoke ? '#34323a85' : 'rgba(216,151,104,.29)');
      cloud.addColorStop(1, particle.smoke ? '#34323a00' : 'rgba(216,151,104,0)');
      ctx.globalAlpha = fade;
      ctx.fillStyle = cloud;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    } else if (particle.flame) {
      const radius = size * 2.3;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
      glow.addColorStop(0, '#fff5c9');
      glow.addColorStop(.36, '#ff9b32');
      glow.addColorStop(1, '#ff561500');
      ctx.globalAlpha = fade;
      ctx.fillStyle = glow;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    } else if (particle.spark) {
      ctx.globalAlpha = fade;
      ctx.strokeStyle = particle.color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - vx * 2.7, y - vy * 2.7);
      ctx.stroke();
    } else {
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(x, y);
      ctx.rotate(particle.angle);
      ctx.fillStyle = particle.color;
      ctx.fillRect(-size / 2, 0, size, Math.max(1.5, size / 3));
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
}
