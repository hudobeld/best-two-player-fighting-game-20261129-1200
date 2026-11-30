// Ember Clash: game loop, input, rounds and hit resolution.

import { makeFighter, updateFighter, attackBox, bodyBox, boxesOverlap, hurt, MOVES, FLOOR_Y } from './fighter.js';
import { drawStage, drawFighter, drawSparks, drawHud, drawBanner, drawTitle } from './render.js';
import { aiInput } from './ai.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const PALETTES = [
  { body: '#c73e2e', dark: '#7e2418', skin: '#f0c297', accent: '#ffd166' },
  { body: '#2e7e8c', dark: '#1c4f59', skin: '#d9a06b', accent: '#ff9e57' },
];

let mode = 'cpu'; // 'cpu' or '2p'
let phase = 'title'; // title | intro | fight | roundEnd | matchEnd
let phaseT = 0;
let tick = 0;
let timer = 60;
let hitstop = 0;
let shake = 0;
let sparks = [];
let banner = ['', ''];
let rngState = 1234567;
function rng() { rngState = (rngState * 1103515245 + 12345) & 0x7fffffff; return rngState / 0x7fffffff; }

let p1 = makeFighter('EMBER', 300, 1, PALETTES[0]);
let p2 = makeFighter('TIDE', 660, -1, PALETTES[1]);

const keys = new Set();
addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
  keys.add(e.key.toLowerCase());
  if (e.key === 'Enter') advance();
  if (e.key.toLowerCase() === 'm' && phase === 'title') mode = mode === 'cpu' ? '2p' : 'cpu';
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

function readInput(map) {
  return {
    left: keys.has(map.left), right: keys.has(map.right), jump: keys.has(map.jump),
    block: keys.has(map.block), light: keys.has(map.light), heavy: keys.has(map.heavy),
    special: keys.has(map.special),
  };
}
const P1_KEYS = { left: 'a', right: 'd', jump: 'w', block: 's', light: 'f', heavy: 'g', special: 'h' };
const P2_KEYS = { left: 'arrowleft', right: 'arrowright', jump: 'arrowup', block: 'arrowdown', light: 'k', heavy: 'l', special: ';' };

function resetRound() {
  const r1 = p1.rounds, r2 = p2.rounds;
  p1 = makeFighter('EMBER', 300, 1, PALETTES[0]);
  p2 = makeFighter('TIDE', 660, -1, PALETTES[1]);
  p1.rounds = r1; p2.rounds = r2;
  timer = 60;
  sparks = [];
  phase = 'intro'; phaseT = 0;
  banner = [`ROUND ${r1 + r2 + 1}`, 'First to win two rounds takes the match'];
}

function advance() {
  if (phase === 'title' || phase === 'matchEnd') {
    p1.rounds = 0; p2.rounds = 0;
    resetRound();
  }
}

function spawnSparks(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    sparks.push({
      x, y, vx: (rng() - 0.5) * 7, vy: (rng() - 0.7) * 6,
      life: 14 + rng() * 10, maxLife: 24, color,
    });
  }
}

function resolveHit(attacker, defender) {
  const box = attackBox(attacker);
  if (!box || !boxesOverlap(box, bodyBox(defender))) return;
  attacker.hitDone = true;
  const m = MOVES[attacker.move];
  const dir = attacker.facing;
  const blocked = defender.blocking && defender.y >= FLOOR_Y;
  const result = hurt(defender, m.damage, m.push, dir, blocked);
  attacker.meter = Math.min(100, attacker.meter + m.meter);
  defender.meter = Math.min(100, defender.meter + 5);
  const hx = defender.x - dir * 22, hy = defender.y - 72;
  if (result === 'block') {
    spawnSparks(hx, hy, '#a0dcff', 6);
    hitstop = 2;
  } else {
    spawnSparks(hx, hy, '#ffd166', attacker.move === 'light' ? 8 : 14);
    hitstop = attacker.move === 'light' ? 3 : 6;
    shake = attacker.move === 'light' ? 3 : 7;
  }
}

function endRound(winner) {
  winner.rounds++;
  phase = 'roundEnd'; phaseT = 0;
  banner = winner.rounds >= 2
    ? [`${winner.name} WINS`, 'Press ENTER for a rematch']
    : [`${winner.name} TAKES THE ROUND`, ''];
  if (winner.rounds >= 2) phase = 'matchEnd';
}

function step() {
  tick++;
  phaseT++;
  if (hitstop > 0) { hitstop--; return; }
  if (shake > 0) shake *= 0.82;

  for (const s of sparks) { s.x += s.vx; s.y += s.vy; s.vy += 0.35; s.life--; }
  sparks = sparks.filter((s) => s.life > 0);

  if (phase === 'intro') {
    if (phaseT > 70) { phase = 'fight'; banner = ['FIGHT!', '']; phaseT = 0; }
    return;
  }
  if (phase === 'roundEnd') {
    updateFighter(p1, {}, p2); updateFighter(p2, {}, p1);
    if (phaseT > 130) resetRound();
    return;
  }
  if (phase !== 'fight') return;
  if (phaseT > 40) banner = ['', ''];

  timer -= 1 / 60;
  const in1 = readInput(P1_KEYS);
  const in2 = mode === 'cpu' ? aiInput(p2, p1, tick, rng) : readInput(P2_KEYS);
  updateFighter(p1, in1, p2);
  updateFighter(p2, in2, p1);
  resolveHit(p1, p2);
  resolveHit(p2, p1);

  if (p1.ko || p2.ko) endRound(p1.ko ? p2 : p1);
  else if (timer <= 0) endRound(p1.hp >= p2.hp ? p1 : p2);
}

function draw() {
  ctx.save();
  if (shake > 0.4) ctx.translate((rng() - 0.5) * shake, (rng() - 0.5) * shake);
  if (phase === 'title') {
    drawTitle(ctx, W, H, tick);
    drawFighter(ctx, { ...p1, x: 330, stateT: tick });
    drawFighter(ctx, { ...p2, x: 630, stateT: tick + 20 });
  } else {
    drawStage(ctx, W, H, tick);
    const celebrate = phase === 'roundEnd' || phase === 'matchEnd';
    drawFighter(ctx, celebrate && !p1.ko ? { ...p1, stateT: tick } : p1);
    drawFighter(ctx, celebrate && !p2.ko ? { ...p2, stateT: tick } : p2);
    drawSparks(ctx, sparks);
    drawHud(ctx, W, p1, p2, timer, mode);
    if (banner[0]) drawBanner(ctx, W, H, banner[0], banner[1]);
  }
  ctx.restore();
}

// Deterministic scenes for screenshots: ?shot=title|fight|ko
function setupShot() {
  if (shot === 'fight') {
    phase = 'fight'; phaseT = 200; timer = 37;
    p1.x = 430; p1.hp = 78; p1.meter = 62; p1.rounds = 1;
    p1.state = 'attack'; p1.move = 'heavy'; p1.stateT = 13; p1.hitDone = true;
    p2.x = 520; p2.hp = 54; p2.meter = 30; p2.state = 'hurt'; p2.stateT = 3; p2.flash = 5;
    spawnSparks(498, 380, '#ffd166', 26);
    spawnSparks(498, 380, '#ff9e57', 12);
    shake = 4;
  } else if (shot === 'ko') {
    phase = 'matchEnd'; phaseT = 30; timer = 12;
    p1.x = 430; p1.hp = 41; p1.rounds = 2; p1.meter = 80;
    p2.x = 540; p2.hp = 0; p2.ko = true; p2.rounds = 1;
    banner = ['EMBER WINS', 'Press ENTER for a rematch'];
  }
}
setupShot();

function frame() {
  if (!shot) step();
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
