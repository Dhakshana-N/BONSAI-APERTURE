import { BarrierPhase, BranchObstacle, ColorBarrier } from './types';

const PHASE_RGB: Record<BarrierPhase, { r: number; g: number; b: number }> = {
  [BarrierPhase.CYAN]: { r: 14, g: 184, b: 204 },
  [BarrierPhase.AMBER]: { r: 238, g: 158, b: 24 },
  [BarrierPhase.RED]: { r: 224, g: 48, b: 48 },
};

export function updateBarriers(barriers: ColorBarrier[], elapsed: number, dt: number): void {
  for (const b of barriers) {
    const cycle = b.cyanDuration + b.amberDuration + b.redDuration;
    const t = ((elapsed + b.phaseOffset) % cycle + cycle) % cycle;

    if (t < b.cyanDuration) {
      b.phase = BarrierPhase.CYAN;
      b.phaseProgress = t / b.cyanDuration;
    } else if (t < b.cyanDuration + b.amberDuration) {
      b.phase = BarrierPhase.AMBER;
      b.phaseProgress = (t - b.cyanDuration) / b.amberDuration;
    } else {
      b.phase = BarrierPhase.RED;
      b.phaseProgress = (t - b.cyanDuration - b.amberDuration) / b.redDuration;
    }

    // Smooth colour transition interpolation
    const target = PHASE_RGB[b.phase];
    const blendRate = Math.min(1, dt * 8.5);
    b.colorBlend.r += (target.r - b.colorBlend.r) * blendRate;
    b.colorBlend.g += (target.g - b.colorBlend.g) * blendRate;
    b.colorBlend.b += (target.b - b.colorBlend.b) * blendRate;
  }
}

export function isBarrierDangerous(b: ColorBarrier): boolean {
  // CYAN is completely safe. AMBER is a caution phase (first 0.45s grace for players exiting,
  // then warns/blocks); RED is fully locked and dangerous.
  if (b.phase === BarrierPhase.RED) return true;
  if (b.phase === BarrierPhase.AMBER && b.phaseProgress > 0.55) return true;
  return false;
}

export function updateBranchObstacles(branches: BranchObstacle[], elapsed: number): void {
  for (const br of branches) {
    if (br.kind !== 'moving' || !br.moveRange || !br.moveSpeed) continue;
    const offset = Math.sin(elapsed * br.moveSpeed + (br.phase ?? 0)) * br.moveRange;
    if (br.moveAxis === 'y') {
      br.y = br.originY + offset;
    } else {
      br.x = br.originX + offset;
    }
  }
}

export function drawColorBarrier(ctx: CanvasRenderingContext2D, b: ColorBarrier, time: number): void {
  const r = Math.round(b.colorBlend.r);
  const g = Math.round(b.colorBlend.g);
  const bl = Math.round(b.colorBlend.b);
  const rgb = `${r}, ${g}, ${bl}`;

  ctx.save();

  // Decorative wooden emitter posts at top and bottom of barrier
  ctx.fillStyle = '#573b27';
  ctx.strokeStyle = '#291b12';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(b.x - 6, b.y - 6, b.w + 12, 12, 4);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(b.x - 6, b.y + b.h - 6, b.w + 12, 10, 4);
  ctx.fill();
  ctx.stroke();

  // Energy field beam
  if (b.phase === BarrierPhase.CYAN) {
    // Safe translucent open mist curtain
    const mistGrad = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y);
    mistGrad.addColorStop(0, `rgba(${rgb}, 0.08)`);
    mistGrad.addColorStop(0.5, `rgba(${rgb}, 0.24)`);
    mistGrad.addColorStop(1, `rgba(${rgb}, 0.08)`);
    ctx.fillStyle = mistGrad;
    ctx.fillRect(b.x + 2, b.y + 6, b.w - 4, b.h - 12);

    // Floating gentle cyan droplets
    ctx.fillStyle = `rgba(186, 245, 255, 0.75)`;
    for (let i = 0; i < 4; i++) {
      const py = b.y + 14 + (((time * 42 + i * 32) % (b.h - 28)));
      const px = b.x + b.w / 2 + Math.sin(time * 3 + i * 2) * 6;
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (b.phase === BarrierPhase.AMBER) {
    // Caution pulsing stripes
    const pulse = 0.48 + Math.sin(time * 14) * 0.2;
    ctx.fillStyle = `rgba(${rgb}, ${pulse})`;
    ctx.fillRect(b.x + 1, b.y + 6, b.w - 2, b.h - 12);

    // Diagonal warning chevrons
    ctx.save();
    ctx.beginPath();
    ctx.rect(b.x + 1, b.y + 6, b.w - 2, b.h - 12);
    ctx.clip();
    ctx.strokeStyle = 'rgba(255, 248, 220, 0.65)';
    ctx.lineWidth = 3;
    const shift = (time * 36) % 18;
    for (let y = b.y - 20; y < b.y + b.h + 20; y += 18) {
      ctx.beginPath();
      ctx.moveTo(b.x - 4, y + shift);
      ctx.lineTo(b.x + b.w + 4, y + 12 + shift);
      ctx.stroke();
    }
    ctx.restore();
  } else {
    // RED: Dangerous solid crimson lattice
    const glowGrad = ctx.createLinearGradient(b.x - 10, b.y, b.x + b.w + 10, b.y);
    glowGrad.addColorStop(0, `rgba(${rgb}, 0)`);
    glowGrad.addColorStop(0.5, `rgba(${rgb}, 0.36)`);
    glowGrad.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = glowGrad;
    ctx.fillRect(b.x - 10, b.y + 6, b.w + 20, b.h - 12);

    ctx.fillStyle = `rgba(${rgb}, 0.82)`;
    ctx.fillRect(b.x + 2, b.y + 6, b.w - 4, b.h - 12);

    // Inner bright core lines
    ctx.strokeStyle = 'rgba(255, 225, 225, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(b.x + b.w * 0.35, b.y + 8);
    ctx.lineTo(b.x + b.w * 0.35, b.y + b.h - 8);
    ctx.moveTo(b.x + b.w * 0.65, b.y + 8);
    ctx.lineTo(b.x + b.w * 0.65, b.y + b.h - 8);
    ctx.stroke();
  }

  // Phase status medallion floating cleanly on the pergola header above barrier
  const cx = b.x + b.w / 2;
  const badgeY = b.y - 22;

  ctx.fillStyle = '#23201b';
  ctx.strokeStyle = `rgb(${rgb})`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(cx - 34, badgeY - 13, 68, 24, 12);
  ctx.fill();
  ctx.stroke();

  // Phase progress bar inside medallion bottom
  ctx.fillStyle = `rgba(${rgb}, 0.85)`;
  ctx.fillRect(cx - 26, badgeY + 7, 52 * (1 - b.phaseProgress), 2.5);

  // Explicit text label + shape cue for color-blind accessibility
  const label =
    b.phase === BarrierPhase.CYAN ? '○ SAFE' : b.phase === BarrierPhase.AMBER ? '△ WAIT' : '✕ STOP';
  ctx.fillStyle = b.phase === BarrierPhase.CYAN ? '#7eeeff' : b.phase === BarrierPhase.AMBER ? '#fde08d' : '#fca5a5';
  ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, badgeY - 1);

  ctx.restore();
}

export function drawBranchObstacle(ctx: CanvasRenderingContext2D, br: BranchObstacle, time: number): void {
  ctx.save();

  if (br.kind === 'ground') {
    // Gnarled overgrowing root knot with thorns
    const cx = br.x + br.w / 2;
    const baseY = br.y + br.h;
    ctx.fillStyle = '#4f3524';
    ctx.strokeStyle = '#261810';
    ctx.lineWidth = 1.8;

    ctx.beginPath();
    ctx.moveTo(br.x + 2, baseY);
    ctx.quadraticCurveTo(br.x + 8, br.y + 4, cx - 4, br.y + 6);
    ctx.quadraticCurveTo(cx + 6, br.y - 2, br.x + br.w - 6, br.y + 10);
    ctx.quadraticCurveTo(br.x + br.w, br.y + 18, br.x + br.w - 2, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sharp crimson-tipped thorns
    ctx.fillStyle = '#b84238';
    const thorns = [
      { x: br.x + 9, y: br.y + 9, dx: -5, dy: -8 },
      { x: cx, y: br.y + 4, dx: 0, dy: -9 },
      { x: br.x + br.w - 10, y: br.y + 10, dx: 6, dy: -8 },
    ];
    for (const th of thorns) {
      ctx.beginPath();
      ctx.moveTo(th.x - 3, th.y + 3);
      ctx.lineTo(th.x + th.dx, th.y + th.dy);
      ctx.lineTo(th.x + 3, th.y + 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Little dark green sprout leaves
    ctx.fillStyle = '#3b6e44';
    ctx.beginPath();
    ctx.ellipse(br.x + 6, baseY - 6, 6, 3, -0.4, 0, Math.PI * 2);
    ctx.ellipse(br.x + br.w - 6, baseY - 6, 6, 3, 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (br.kind === 'hanging') {
    // Overhanging canopy vine / thorny branch from above
    const sway = Math.sin(time * 2.4 + br.x * 0.02) * 2.2;
    ctx.fillStyle = '#4e3523';
    ctx.strokeStyle = '#24170f';
    ctx.lineWidth = 1.8;

    // Support vertical vine anchors reaching upwards
    ctx.strokeStyle = '#3d5e3b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(br.x + 18, br.y - 120);
    ctx.quadraticCurveTo(br.x + 14 + sway, br.y - 50, br.x + 18, br.y + 6);
    ctx.moveTo(br.x + br.w - 18, br.y - 120);
    ctx.quadraticCurveTo(br.x + br.w - 22 + sway, br.y - 50, br.x + br.w - 18, br.y + 6);
    ctx.stroke();

    // Main horizontal thorny bough
    ctx.fillStyle = '#593b27';
    ctx.strokeStyle = '#24170f';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(br.x, br.y + sway * 0.4, br.w, br.h - 10, 10);
    ctx.fill();
    ctx.stroke();

    // Hanging foliage tufts and thorns underneath
    for (let x = br.x + 12; x < br.x + br.w - 8; x += 20) {
      ctx.fillStyle = '#b84238';
      ctx.beginPath();
      ctx.moveTo(x - 4, br.y + br.h - 11 + sway * 0.4);
      ctx.lineTo(x, br.y + br.h + 2 + sway * 0.5);
      ctx.lineTo(x + 4, br.y + br.h - 11 + sway * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Lush canopy leaves on top
    ctx.fillStyle = '#3c7a49';
    for (let x = br.x + 10; x <= br.x + br.w - 10; x += 18) {
      ctx.beginPath();
      ctx.arc(x, br.y + 2 + sway * 0.3, 11, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (br.kind === 'thorny') {
    // Wild thorny bramble plant
    const cx = br.x + br.w / 2;
    const baseY = br.y + br.h;
    const pulse = Math.sin(time * 3.8 + br.x) * 1.4;

    ctx.fillStyle = '#2d5738';
    ctx.strokeStyle = '#19311f';
    ctx.lineWidth = 1.8;

    // Layered bramble mounds
    ctx.beginPath();
    ctx.arc(cx - 10, baseY - 12, 13, 0, Math.PI * 2);
    ctx.arc(cx + 10, baseY - 12, 13, 0, Math.PI * 2);
    ctx.arc(cx, baseY - 20 + pulse, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Radiating spikes
    ctx.fillStyle = '#d14b3f';
    ctx.strokeStyle = '#3b1512';
    ctx.lineWidth = 1.3;
    const angles = [-2.5, -1.95, -1.57, -1.15, -0.65];
    for (const a of angles) {
      const sx = cx + Math.cos(a) * 14;
      const sy = baseY - 16 + Math.sin(a) * 14 + pulse * 0.5;
      const tx = cx + Math.cos(a) * 24;
      const ty = baseY - 16 + Math.sin(a) * 24 + pulse * 0.7;
      ctx.beginPath();
      ctx.moveTo(sx - Math.sin(a) * 3.5, sy + Math.cos(a) * 3.5);
      ctx.lineTo(tx, ty);
      ctx.lineTo(sx + Math.sin(a) * 3.5, sy - Math.cos(a) * 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // Moving patrolling branch knot with subtle track guide
    const range = br.moveRange ?? 45;
    if (br.moveAxis !== 'y') {
      ctx.strokeStyle = 'rgba(72, 48, 30, 0.45)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(br.originX - range + 10, br.y + br.h - 2);
      ctx.lineTo(br.originX + range + br.w - 10, br.y + br.h - 2);
      ctx.stroke();
    }

    const cx = br.x + br.w / 2;
    const cy = br.y + br.h / 2;
    const rot = time * 3.4;

    ctx.translate(cx, cy);
    ctx.rotate(rot);

    // Spinning thorny wooden knot
    ctx.fillStyle = '#5e3c25';
    ctx.strokeStyle = '#24170e';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 6 rotating thorns
    ctx.fillStyle = '#d44c3e';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a - 0.25) * 11, Math.sin(a - 0.25) * 11);
      ctx.lineTo(Math.cos(a) * 20, Math.sin(a) * 20);
      ctx.lineTo(Math.cos(a + 0.25) * 11, Math.sin(a + 0.25) * 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Inner amber knot eye
    ctx.fillStyle = '#f2b84b';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
