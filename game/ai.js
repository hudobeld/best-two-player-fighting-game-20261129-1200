// A simple readable CPU opponent: approaches, strikes in range, blocks sometimes.

export function aiInput(me, foe, tick, rng) {
  const input = { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false };
  if (me.ko || foe.ko) return input;
  const dist = foe.x - me.x;
  const adist = Math.abs(dist);
  const toward = dist > 0 ? 'right' : 'left';

  // React to an incoming attack: block often, jump rarely.
  if (foe.state === 'attack' && adist < 150) {
    if (rng() < 0.55) { input.block = true; return input; }
    if (rng() < 0.18) input.jump = true;
  }

  if (adist > 120) {
    input[toward] = true;
    if (rng() < 0.01) input.jump = true;
  } else if (adist > 62) {
    input[toward] = true;
    if (rng() < 0.10) input.heavy = true;
    if (me.meter >= 50 && rng() < 0.25) input.special = true;
  } else {
    const r = rng();
    if (r < 0.16) input.light = true;
    else if (r < 0.22) input.heavy = true;
    else if (r < 0.30) input.block = true;
    else if (r < 0.34) input[toward === 'right' ? 'left' : 'right'] = true;
  }
  if (tick % 90 === 0 && rng() < 0.3) input.jump = true;
  return input;
}
