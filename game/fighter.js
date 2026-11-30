// Fighter state, moves and per-frame updates for Ember Clash.

export const FLOOR_Y = 452;
export const STAGE_LEFT = 40;
export const STAGE_RIGHT = 920;

export const MOVES = {
  light:   { startup: 5,  active: 4, recovery: 9,  reach: 74,  damage: 6,  push: 5,  meter: 8 },
  heavy:   { startup: 11, active: 5, recovery: 18, reach: 96,  damage: 12, push: 10, meter: 12 },
  special: { startup: 8,  active: 6, recovery: 16, reach: 130, damage: 16, push: 14, meter: 0, cost: 50 },
};

export function makeFighter(name, x, facing, palette) {
  return {
    name, x, y: FLOOR_Y, vx: 0, vy: 0, facing,
    hp: 100, meter: 0, rounds: 0,
    state: 'idle', stateT: 0, move: null, hitDone: false,
    blocking: false, crouch: false, flash: 0, ko: false,
    palette,
  };
}

export function startMove(f, kind) {
  if (f.state === 'attack' || f.state === 'hurt' || f.ko) return false;
  const m = MOVES[kind];
  if (kind === 'special') {
    if (f.meter < m.cost) return false;
    f.meter -= m.cost;
    f.vx = f.facing * 7; // lunging strike
  }
  f.state = 'attack'; f.stateT = 0; f.move = kind; f.hitDone = false;
  return true;
}

export function hurt(f, damage, push, dir, blocked) {
  if (blocked) {
    f.hp = Math.max(1, f.hp - 1); // chip damage never KOs
    f.vx = dir * push * 0.5;
    f.flash = 4;
    return 'block';
  }
  f.hp = Math.max(0, f.hp - damage);
  f.state = 'hurt'; f.stateT = 0; f.move = null;
  f.vx = dir * push;
  f.flash = 6;
  if (f.hp <= 0) f.ko = true;
  return 'hit';
}

export function updateFighter(f, input, foe) {
  f.stateT++;
  if (f.flash > 0) f.flash--;
  const onGround = f.y >= FLOOR_Y;

  if (f.ko) { f.vx *= 0.9; }
  else if (f.state === 'attack') {
    const m = MOVES[f.move];
    if (f.stateT >= m.startup + m.active + m.recovery) { f.state = 'idle'; f.move = null; }
  } else if (f.state === 'hurt') {
    if (f.stateT >= 12) f.state = 'idle';
  } else {
    f.blocking = !!input.block && onGround;
    if (!f.blocking) {
      if (input.left) f.vx = -3.4;
      else if (input.right) f.vx = 3.4;
      else f.vx = 0;
      if (input.jump && onGround) f.vy = -11.5;
      if (input.light) startMove(f, 'light');
      else if (input.heavy) startMove(f, 'heavy');
      else if (input.special) startMove(f, 'special');
    } else {
      f.vx = 0;
    }
  }

  // Gravity and floor.
  f.vy += 0.65;
  f.x += f.vx;
  f.y += f.vy;
  if (f.y >= FLOOR_Y) { f.y = FLOOR_Y; f.vy = 0; }
  if (f.state !== 'attack') f.vx *= onGround ? 0.6 : 0.98;
  f.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f.x));

  // Always face the opponent while free.
  if (f.state === 'idle' && !f.ko) f.facing = foe.x >= f.x ? 1 : -1;

  // Body push: fighters cannot overlap.
  const gap = f.x - foe.x;
  if (Math.abs(gap) < 44 && Math.abs(f.y - foe.y) < 60) {
    f.x += gap >= 0 ? 2 : -2;
  }
}

export function attackBox(f) {
  if (f.state !== 'attack') return null;
  const m = MOVES[f.move];
  if (f.stateT < m.startup || f.stateT >= m.startup + m.active || f.hitDone) return null;
  const x0 = f.facing > 0 ? f.x + 16 : f.x - 16 - m.reach;
  return { x0, x1: x0 + m.reach, y0: f.y - 96, y1: f.y - 30 };
}

export function bodyBox(f) {
  return { x0: f.x - 20, x1: f.x + 20, y0: f.y - 104, y1: f.y };
}

export function boxesOverlap(a, b) {
  return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
}
