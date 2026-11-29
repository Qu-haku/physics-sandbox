import { AMBER, FLOOR, GREEN, PAPER, RED } from './config.js';

export function createEffects(random) {
  return { particles: [], waves: [], meter: 0, peak: 0, shake: 0, flash: 0, random };
}

export function burst(effects, x, y, force, material = 'wood') {
  const random = effects.random;
  for (let i = 0; i < Math.min(100, 9 + force * 2.1); i++) {
    const angle = random() * Math.PI * 2;
    const speed = (1 + random() * force * .31);
    const dust = i % 3 === 0 && material !== 'success';
    const spark = !dust && (material === 'steel' || material === 'boom') && i % 2 === 0;
    const ttl = dust ? 38 + random() * 28 : 14 + random() * (material === 'success' ? 74 : 34);
    effects.particles.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 1.8,
      ttl, max: ttl, dust, spark, angle, size: dust ? 8 + random() * 22 : 2 + random() * 7,
      color: (material === 'success' ? [GREEN, PAPER, AMBER, '#fff'] :
        material === 'boom' ? ['#fff6c1', AMBER, RED, '#79534a'] :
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
  if (effects.particles.length > 650) effects.particles.splice(0, effects.particles.length - 650);
}

export function advanceEffects(effects) {
  for (const particle of effects.particles) {
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.vx *= particle.dust ? .91 : .988;
    particle.vy += particle.dust ? -.025 : .19;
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
      cloud.addColorStop(0, 'rgba(236,176,119,.65)');
      cloud.addColorStop(.55, 'rgba(216,151,104,.29)');
      cloud.addColorStop(1, 'rgba(216,151,104,0)');
      ctx.globalAlpha = fade;
      ctx.fillStyle = cloud;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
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
