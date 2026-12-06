import { PlayerState, Vec2 } from './types';

export function createPlayer(spawn: Vec2): PlayerState {
  return {
    x: spawn.x,
    y: spawn.y,
    w: 32,
    h: 48,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    anim: 'idle',
    animTime: 0,
    landTimer: 0,
    squashX: 1,
    squashY: 1,
    invulnTimer: 0,
    blinkTimer: 2.2,
    scarfWave: 0,
    safePos: { x: spawn.x, y: spawn.y },
  };
}

export function drawGardener(ctx: CanvasRenderingContext2D, p: PlayerState, time: number): void {
  // Invulnerability blink after respawn
  if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 14) % 2 === 0) {
    return;
  }

  const cx = p.x + p.w / 2;
  const bottomY = p.y + p.h;

  ctx.save();
  ctx.translate(cx, bottomY);

  // Subtle ground shadow when near ground
  if (p.grounded) {
    ctx.fillStyle = 'rgba(22, 34, 24, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, -1, 16 * p.squashX, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Flip horizontally according to facing direction and apply squash/stretch
  ctx.scale(p.facing * p.squashX, p.squashY);

  // Animation offsets
  let bodyBob = 0;
  let legPhase = 0;
  let armSwing = 0;
  let lean = 0;
  let hatTilt = 0;

  if (p.anim === 'idle') {
    bodyBob = Math.sin(time * 3.6) * 1.4;
    hatTilt = Math.sin(time * 2.2) * 0.03;
  } else if (p.anim === 'walk') {
    legPhase = p.animTime * 11;
    bodyBob = Math.abs(Math.sin(legPhase)) * -2.8;
    armSwing = Math.sin(legPhase) * 0.45;
    lean = 0.06;
    hatTilt = -0.05 + Math.sin(legPhase) * 0.04;
  } else if (p.anim === 'run') {
    legPhase = p.animTime * 16;
    bodyBob = Math.abs(Math.sin(legPhase)) * -4.2;
    armSwing = Math.sin(legPhase) * 0.72;
    lean = 0.14;
    hatTilt = -0.1 + Math.sin(legPhase) * 0.05;
  } else if (p.anim === 'jump') {
    bodyBob = -2;
    lean = 0.08;
    hatTilt = -0.12;
  } else if (p.anim === 'fall') {
    bodyBob = 0;
    lean = -0.04;
    hatTilt = 0.1;
  } else if (p.anim === 'land') {
    bodyBob = 2.5;
    hatTilt = 0.06;
  }

  ctx.rotate(lean);

  // Fluttering terracotta gardener's scarf behind torso
  const scarfFlutter = Math.sin(p.scarfWave) * 3.5;
  const scarfTailX = -15 - Math.min(10, Math.abs(p.vx) * 0.035);
  ctx.fillStyle = '#d96b43';
  ctx.strokeStyle = '#3b251c';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-4, -27 + bodyBob);
  ctx.quadraticCurveTo(scarfTailX * 0.6, -24 + bodyBob + scarfFlutter * 0.6, scarfTailX, -20 + bodyBob + scarfFlutter);
  ctx.lineTo(scarfTailX + 2, -15 + bodyBob + scarfFlutter);
  ctx.quadraticCurveTo(scarfTailX * 0.5, -18 + bodyBob + scarfFlutter * 0.4, -3, -21 + bodyBob);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Legs & little wooden boots
  const leftLegSwing = p.anim === 'jump' ? -5 : p.anim === 'fall' ? 3 : Math.sin(legPhase) * 6.5;
  const rightLegSwing = p.anim === 'jump' ? 4 : p.anim === 'fall' ? -3 : -Math.sin(legPhase) * 6.5;

  // Back leg
  ctx.fillStyle = '#3f4a3c';
  ctx.strokeStyle = '#242b22';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-7 + leftLegSwing * 0.5, -13 + Math.min(0, leftLegSwing * 0.35), 6, 11, 3);
  ctx.fill();
  ctx.stroke();

  // Back boot
  ctx.fillStyle = '#6e452b';
  ctx.beginPath();
  ctx.roundRect(-8 + leftLegSwing * 0.5, -5 + Math.min(0, leftLegSwing * 0.35), 9, 5, 2.5);
  ctx.fill();
  ctx.stroke();

  // Front leg
  ctx.fillStyle = '#4e5d4a';
  ctx.beginPath();
  ctx.roundRect(1 + rightLegSwing * 0.5, -13 + Math.min(0, rightLegSwing * 0.35), 6, 11, 3);
  ctx.fill();
  ctx.stroke();

  // Front boot
  ctx.fillStyle = '#855333';
  ctx.beginPath();
  ctx.roundRect(1 + rightLegSwing * 0.5, -5 + Math.min(0, rightLegSwing * 0.35), 9, 5, 2.5);
  ctx.fill();
  ctx.stroke();

  // Torso: cream linen tunic
  ctx.fillStyle = '#f2ead9';
  ctx.strokeStyle = '#2d241c';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-10, -30 + bodyBob, 20, 20, 6);
  ctx.fill();
  ctx.stroke();

  // Sage-pine gardener apron
  ctx.fillStyle = '#3b7352';
  ctx.beginPath();
  ctx.roundRect(-8.5, -24 + bodyBob, 17, 15, [2, 2, 5, 5]);
  ctx.fill();
  ctx.stroke();

  // Apron pocket & brass shears glint
  ctx.fillStyle = '#2c583e';
  ctx.fillRect(-4, -18 + bodyBob, 8, 5);
  ctx.fillStyle = '#e8b954';
  ctx.beginPath();
  ctx.arc(5.5, -19 + bodyBob, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Front arm swinging
  ctx.save();
  ctx.translate(2, -24 + bodyBob);
  ctx.rotate(p.anim === 'jump' ? -0.9 : armSwing);
  ctx.fillStyle = '#f2ead9';
  ctx.strokeStyle = '#2d241c';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-3, 0, 6, 12, 3);
  ctx.fill();
  ctx.stroke();
  // Little hand
  ctx.fillStyle = '#f7d6b8';
  ctx.beginPath();
  ctx.arc(0, 12, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Scarf collar
  ctx.fillStyle = '#d96b43';
  ctx.beginPath();
  ctx.roundRect(-9.5, -31 + bodyBob, 19, 5.5, 2.5);
  ctx.fill();
  ctx.stroke();

  // Head
  const headY = -39 + bodyBob;
  ctx.fillStyle = '#fae0c5';
  ctx.strokeStyle = '#2d241c';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, headY, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rosy cheek
  ctx.fillStyle = 'rgba(235, 118, 106, 0.45)';
  ctx.beginPath();
  ctx.ellipse(5.5, headY + 3, 2.8, 1.7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes (with periodic blink)
  const isBlinking = p.blinkTimer < 0;
  ctx.fillStyle = '#231f1b';
  if (isBlinking) {
    ctx.strokeStyle = '#231f1b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(2, headY);
    ctx.lineTo(6.5, headY);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(4.2, headY - 0.5, 1.9, 0, Math.PI * 2);
    ctx.fill();
    // Tiny eye highlight
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(4.8, headY - 1.2, 0.7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cute small smile
  ctx.strokeStyle = '#5c3c2d';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(4.5, headY + 2.8, 2.4, 0.2, Math.PI * 0.78);
  ctx.stroke();

  // Woven conical bamboo gardener hat (Sugegasa)
  ctx.save();
  ctx.translate(0, headY - 6.5);
  ctx.rotate(hatTilt);

  // Hat underside shadow
  ctx.fillStyle = '#a87d44';
  ctx.beginPath();
  ctx.ellipse(0, 1.5, 19, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hat cone body
  const hatGrad = ctx.createLinearGradient(0, -13, 0, 3);
  hatGrad.addColorStop(0, '#f0d592');
  hatGrad.addColorStop(0.65, '#d9b162');
  hatGrad.addColorStop(1, '#ba8c41');
  ctx.fillStyle = hatGrad;
  ctx.strokeStyle = '#3b2916';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-21, 1.5);
  ctx.quadraticCurveTo(-7, -11, 0, -13.5);
  ctx.quadraticCurveTo(7, -11, 21, 1.5);
  ctx.quadraticCurveTo(0, 5.2, -21, 1.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Woven rib lines on hat
  ctx.strokeStyle = 'rgba(110, 74, 28, 0.35)';
  ctx.lineWidth = 1;
  for (const offset of [-11, -5, 5, 11]) {
    ctx.beginPath();
    ctx.moveTo(0, -12.5);
    ctx.lineTo(offset, 2);
    ctx.stroke();
  }

  // Crimson silk band + little leaf sprout on top
  ctx.fillStyle = '#c84b3a';
  ctx.beginPath();
  ctx.roundRect(-8.5, -4.5, 17, 3.2, 1.5);
  ctx.fill();

  // Cute tiny sprout leaf on hat peak
  ctx.fillStyle = '#6bbf59';
  ctx.strokeStyle = '#254a26';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(3.5, -15, 4.5, 2.2, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}
