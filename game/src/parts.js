import { byId, FLOOR } from './config.js';

const { Bodies, Body, Composite, Constraint, Query, Vector } = window.Matter;

export function addPart(world, kind, placement, options = {}) {
  const spec = byId[kind] ?? { w: 52, h: 52, round: kind === 'shot' };
  const { x, y, w = spec.w, h = spec.h, angle = 0 } = placement;
  const physics = {
    angle, isStatic: options.fixed ?? kind === 'cannon',
    density: ({ steel: .0035, shot: .019, crate: .0012 })[kind] ?? .0014,
    restitution: ({ rubber: .87, wheel: .32 })[kind] ?? .07,
    friction: kind === 'crate' ? .035 : .58,
    frictionAir: kind === 'crate' ? .017 : .009,
    collisionFilter: { group: options.group ?? 0 }
  };
  const body = spec.round ? Bodies.circle(x, y, w / 2, physics) : Bodies.rectangle(x, y, w, h, physics);
  body.part = { kind, w, h, built: !!options.built, marked: !!options.marked, protected: !!options.protected };
  Composite.add(world.engine.world, body);
  world.parts.push(body);
  return body;
}

export function bodyAt(world, point, exclude) {
  return Query.point(world.parts.filter(body => body !== exclude), point).at(-1);
}

export function addJoint(world, bodyA, bodyB, anchorA, anchorB, rope = false, length = 0) {
  const constraint = Constraint.create({
    bodyA, bodyB,
    pointA: bodyA ? Vector.sub(anchorA, bodyA.position) : { ...anchorA },
    pointB: bodyB ? Vector.sub(anchorB, bodyB.position) : { ...anchorB },
    length, stiffness: rope ? .85 : .76, damping: rope ? .09 : .28
  });
  const joint = { constraint, rope, strain: 0 };
  world.joints.push(joint);
  Composite.add(world.engine.world, constraint);
  return joint;
}

export function jointPoints(joint) {
  return [Constraint.pointAWorld(joint.constraint), Constraint.pointBWorld(joint.constraint)];
}

export function removeJoint(world, joint) {
  Composite.remove(world.engine.world, joint.constraint);
  world.joints.splice(world.joints.indexOf(joint), 1);
}

export function removePart(world, body) {
  for (const joint of [...world.joints]) {
    const { bodyA, bodyB } = joint.constraint;
    if (bodyA === body || bodyB === body) removeJoint(world, joint);
  }
  Composite.remove(world.engine.world, body);
  world.parts.splice(world.parts.indexOf(body), 1);
}

export function placementFor(tool, start, end, rotation, scale) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const distance = Math.hypot(dx, dy);
  if (tool.long && distance > 8) {
    const w = Math.min(390, distance);
    const angle = Math.atan2(dy, dx);
    return { x: start.x + Math.cos(angle) * w / 2, y: start.y + Math.sin(angle) * w / 2, angle, w, h: tool.h * scale };
  }
  const w = tool.w * scale;
  const h = tool.h * scale;
  const depth = tool.round ? h / 2 : Math.abs(Math.sin(rotation)) * w / 2 + Math.abs(Math.cos(rotation)) * h / 2;
  return { x: end.x, y: Math.min(end.y, FLOOR - depth), angle: rotation, w, h };
}

export function endsOf({ x, y, angle, w }) {
  const dx = Math.cos(angle) * w / 2;
  const dy = Math.sin(angle) * w / 2;
  return [{ x: x - dx, y: y - dy }, { x: x + dx, y: y + dy }];
}

export function buildPart(world, tool, placement) {
  const [a, b] = endsOf(placement);
  if (tool.id === 'rope') {
    const left = bodyAt(world, a);
    const right = bodyAt(world, b);
    if (left && left === right) return null;
    if (!left && !right) return null;
    const joint = addJoint(world, left, right, a, b, true, placement.w);
    joint.built = true;
    return joint;
  }
  const body = addPart(world, tool.id, placement, { built: true });
  if (tool.long || tool.id === 'wheel') {
    const endpoints = tool.long ? [a, b] : [body.position];
    for (const point of endpoints) {
      const other = bodyAt(world, point, body);
      if (other && !['shot', 'tnt', 'rubber', 'crate'].includes(other.part.kind)) {
        addJoint(world, body, other, point, point);
        if (tool.id === 'wheel' || other.part.kind === 'wheel') {
          const group = other.collisionFilter.group || Body.nextGroup(true);
          body.collisionFilter.group = group;
          other.collisionFilter.group = group;
        } else {
          const brace = Vector.add(point, Vector.mult(Vector.sub(body.position, point), .32));
          addJoint(world, body, other, brace, brace);
        }
      } else if (tool.long && point.y >= FLOOR - 9) {
        addJoint(world, body, null, point, { x: point.x, y: FLOOR });
      }
    }
  }
  return body;
}

export function updateJoints(world, onSnap) {
  for (const joint of [...world.joints]) {
    const [a, b] = jointPoints(joint);
    const stretch = Math.hypot(a.x - b.x, a.y - b.y) - joint.constraint.length;
    joint.strain = Math.max(joint.strain * .85, stretch / (joint.rope ? 36 : 16));
    joint.overload = joint.strain > 1 ? (joint.overload ?? 0) + 1 : 0;
    if (joint.overload >= 3) {
      removeJoint(world, joint);
      onSnap(a);
    }
  }
}
