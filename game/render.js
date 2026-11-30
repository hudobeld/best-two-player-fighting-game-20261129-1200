// All drawing for Ember Clash: stage, fighters, HUD, sparks and banners.

import { FLOOR_Y } from './fighter.js';

export function drawStage(ctx, w, h, tick) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#2b1d33');
  sky.addColorStop(0.55, '#5a2e35');
  sky.addColorStop(1, '#8a4b2d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Setting sun and distant ridge.
  ctx.fillStyle = '#e8a34c';
  ctx.beginPath(); ctx.arc(w / 2, 300, 74, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2330';
  ctx.beginPath();
  ctx.moveTo(0, 360);
  for (let x = 0; x <= w; x += 80) ctx.lineTo(x, 330 + 26 * Math.sin(x * 0.011 + 2));
  ctx.lineTo(w, FLOOR_Y); ctx.lineTo(0, FLOOR_Y); ctx.closePath(); ctx.fill();

  // Stone floor with warm lanterns at the edges.
  ctx.fillStyle = '#4a3423';
  ctx.fillRect(0, FLOOR_Y, w, h - FLOOR_Y);
  ctx.fillStyle = '#5d422c';
  ctx.fillRect(0, FLOOR_Y, w, 6);
  for (const lx of [70, w - 70]) {
    ctx.fillStyle = '#2c1e14';
    ctx.fillRect(lx - 4, FLOOR_Y - 92, 8, 92);
    const glow = 0.75 + 0.25 * Math.sin(tick * 0.12 + lx);
    ctx.fillStyle = `rgba(255,190,90,${0.28 * glow})`;
    ctx.beginPath(); ctx.arc(lx, FLOOR_Y - 104, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffcf7d';
    ctx.fillRect(lx - 8, FLOOR_Y - 116, 16, 22);
  }
}

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

export function drawFighter(ctx, f) {
  const p = f.palette;
  const dir = f.facing;
  const bob = f.state === 'idle' ? Math.sin(f.stateT * 0.16) * 2 : 0;
  const hipY = f.y - 52 + bob;
  const shoulderY = f.y - 92 + bob;
  const headY = f.y - 108 + bob;
  const flash = f.flash > 0;

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(f.x, FLOOR_Y + 8, 34, 7, 0, 0, Math.PI * 2); ctx.fill();

  if (f.ko) {
    // Fallen fighter lying on the floor.
    limb(ctx, f.x - 30 * dir, f.y - 8, f.x + 26 * dir, f.y - 8, 13, p.body);
    ctx.fillStyle = p.skin;
    ctx.beginPath(); ctx.arc(f.x + 38 * dir, f.y - 10, 10, 0, Math.PI * 2); ctx.fill();
    return;
  }

  const body = flash ? '#ffffff' : p.body;
  const dark = flash ? '#ffffff' : p.dark;
  const skin = flash ? '#ffffff' : p.skin;

  // Legs: stance, or tucked while airborne.
  const air = f.y < FLOOR_Y - 2;
  if (air) {
    limb(ctx, f.x, hipY, f.x - 12 * dir, f.y - 18, 9, dark);
    limb(ctx, f.x, hipY, f.x + 14 * dir, f.y - 26, 9, dark);
  } else {
    limb(ctx, f.x, hipY, f.x - 16 * dir, f.y - 2, 9, dark);
    limb(ctx, f.x, hipY, f.x + 18 * dir, f.y - 2, 9, dark);
  }

  // Torso and sash.
  limb(ctx, f.x, hipY, f.x + 3 * dir, shoulderY, 15, body);
  limb(ctx, f.x - 2 * dir, hipY - 8, f.x + 8 * dir, shoulderY + 12, 5, p.accent);

  // Head with headband tails.
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(f.x + 5 * dir, headY, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = p.accent;
  ctx.fillRect(f.x + 5 * dir - 10, headY - 9, 20, 5);
  limb(ctx, f.x - 4 * dir, headY - 6, f.x - 16 * dir, headY + 4 + bob, 4, p.accent);

  // Arms by state: guard, strike, block shield, hurt recoil.
  const sx = f.x + 3 * dir, sy = shoulderY + 4;
  if (f.state === 'attack') {
    const reach = f.move === 'heavy' ? 52 : f.move === 'special' ? 66 : 40;
    limb(ctx, sx, sy, sx + reach * dir, sy + 2, 8, skin);
    limb(ctx, sx, sy, sx - 14 * dir, sy + 16, 8, skin);
    ctx.fillStyle = p.accent;
    ctx.beginPath(); ctx.arc(sx + reach * dir, sy + 2, 7, 0, Math.PI * 2); ctx.fill();
  } else if (f.blocking) {
    limb(ctx, sx, sy, sx + 16 * dir, sy + 10, 8, skin);
    limb(ctx, sx, sy, sx + 14 * dir, sy + 22, 8, skin);
    ctx.strokeStyle = 'rgba(160,220,255,0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(f.x + 20 * dir, f.y - 66, 30, -1.1, 1.1, dir < 0); ctx.stroke();
  } else if (f.state === 'hurt') {
    limb(ctx, sx, sy, sx - 20 * dir, sy - 8, 8, skin);
    limb(ctx, sx, sy, sx - 16 * dir, sy + 18, 8, skin);
  } else {
    limb(ctx, sx, sy, sx + 18 * dir, sy + 8, 8, skin);
    limb(ctx, sx, sy, sx + 10 * dir, sy + 20, 8, skin);
  }
}

export function drawSparks(ctx, sparks) {
  for (const s of sparks) {
    ctx.fillStyle = s.color;
    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    ctx.fillRect(s.x - 3, s.y - 3, 6, 6);
  }
  ctx.globalAlpha = 1;
}

function bar(ctx, x, y, w, frac, color, flip) {
  ctx.fillStyle = '#1c1410';
  ctx.fillRect(x - 2, y - 2, w + 4, 18);
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(x, y, w, 14);
  ctx.fillStyle = color;
  const fw = Math.max(0, Math.min(1, frac)) * w;
  ctx.fillRect(flip ? x + w - fw : x, y, fw, 14);
}

export function drawHud(ctx, w, p1, p2, timer, mode) {
  bar(ctx, 28, 22, 380, p1.hp / 100, '#e2543e', false);
  bar(ctx, w - 408, 22, 380, p2.hp / 100, '#e8a34c', true);
  // Meter bars.
  bar(ctx, 28, 46, 220, p1.meter / 100, '#57c7d4', false);
  bar(ctx, w - 248, 46, 220, p2.meter / 100, '#57c7d4', true);

  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillStyle = '#f3e6cf';
  ctx.textAlign = 'left';
  ctx.fillText(p1.name, 30, 80);
  ctx.textAlign = 'right';
  ctx.fillText(p2.name + (mode === 'cpu' ? ' (CPU)' : ''), w - 30, 80);

  // Round pips.
  for (const [f, x, flip] of [[p1, 130, false], [p2, w - 130, true]]) {
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = f.rounds > i ? '#ffd166' : '#4a3a28';
      ctx.beginPath();
      ctx.arc(flip ? x - i * 18 : x + i * 18, 74, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Timer.
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillStyle = timer <= 10 ? '#ff7b6b' : '#f3e6cf';
  ctx.fillText(String(Math.max(0, Math.ceil(timer))), w / 2, 48);
}

export function drawBanner(ctx, w, h, big, small) {
  ctx.fillStyle = 'rgba(12,8,6,0.45)';
  ctx.fillRect(0, h / 2 - 84, w, 168);
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(big, w / 2, h / 2 + 6);
  if (small) {
    ctx.font = '20px Georgia, serif';
    ctx.fillStyle = '#f3e6cf';
    ctx.fillText(small, w / 2, h / 2 + 44);
  }
}

export function drawTitle(ctx, w, h, tick) {
  drawStage(ctx, w, h, tick);
  ctx.textAlign = 'center';
  ctx.font = 'bold 76px Georgia, serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('EMBER CLASH', w / 2, 170);
  ctx.font = '22px Georgia, serif';
  ctx.fillStyle = '#f3e6cf';
  ctx.fillText('Two fighters. One lantern-lit ring. First to win two rounds.', w / 2, 212);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = '#e8dcc8';
  ctx.fillText('Press ENTER to fight the CPU — M toggles 2-player local', w / 2, 300);
  ctx.fillText('P1: A/D move · W jump · S block · F light · G heavy · H special', w / 2, 336);
  ctx.fillText('P2: arrows move/jump/block · K light · L heavy · ; special', w / 2, 364);
  ctx.fillStyle = '#b9a888';
  ctx.fillText('Light is quick, heavy reaches further, special lunges for 50 meter. Blocking stops all but a scratch.', w / 2, 404);
}
