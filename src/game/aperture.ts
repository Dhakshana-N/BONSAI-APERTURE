import { ApertureModalState, SilhouetteType } from './types';

export interface FocusEvaluation {
  focusQuality: number; // 0..100
  sizeAccuracy: number; // 0..100
  alignAccuracy: number; // 0..100
  isCapturable: boolean;
  isPerfect: boolean;
  hint: string;
}

export const CAPTURE_THRESHOLD = 78;
export const PERFECT_THRESHOLD = 92;

export function evaluateApertureFocus(
  currentSize: number,
  targetSize: number,
  currentAlign: number,
  targetAlign: number
): FocusEvaluation {
  const sizeDiff = currentSize - targetSize;
  const alignDiff = currentAlign - targetAlign;
  const sizeErr = Math.abs(sizeDiff);
  const alignErr = Math.abs(alignDiff);

  const sizeAccuracy = Math.max(0, Math.round(100 - sizeErr * 2.2));
  const alignAccuracy = Math.max(0, Math.round(100 - alignErr * 1.65));

  // Weighted combined focus percentage
  const rawQuality = 100 - sizeErr * 1.75 - alignErr * 1.25;
  const focusQuality = Math.max(0, Math.min(100, Math.round(rawQuality)));

  const isCapturable = focusQuality >= CAPTURE_THRESHOLD;
  const isPerfect = focusQuality >= PERFECT_THRESHOLD;

  let hint = 'Press E or Capture to lock silhouette';
  if (!isCapturable) {
    if (sizeErr >= alignErr * 0.85) {
      hint = sizeDiff < 0 ? 'Widen aperture opening (↑)' : 'Narrow aperture opening (↓)';
    } else {
      hint = alignDiff < 0 ? 'Shift alignment right (→)' : 'Shift alignment left (←)';
    }
  } else if (!isPerfect) {
    hint = 'In focus! Fine-tune for +50 Perfect Bonus or press E';
  } else {
    hint = 'Razor sharp focus — Press E for Perfect Capture!';
  }

  return {
    focusQuality,
    sizeAccuracy,
    alignAccuracy,
    isCapturable,
    isPerfect,
    hint,
  };
}

/**
 * Draws one of the bespoke miniature bonsai tree silhouettes centered at (0, 0)
 * scaled cleanly inside radius ~75px.
 */
export function drawBonsaiSilhouette(
  ctx: CanvasRenderingContext2D,
  type: SilhouetteType,
  fillStyle: string,
  scale: number = 1
): void {
  ctx.save();
  ctx.scale(scale, scale);
  ctx.fillStyle = fillStyle;
  ctx.strokeStyle = fillStyle;

  // Ceramic bonsai tray pot at bottom
  ctx.beginPath();
  ctx.moveTo(-36, 46);
  ctx.lineTo(36, 46);
  ctx.lineTo(28, 60);
  ctx.lineTo(-28, 60);
  ctx.closePath();
  ctx.fill();
  // Tray feet
  ctx.fillRect(-24, 59, 9, 4);
  ctx.fillRect(15, 59, 9, 4);

  if (type === 'windswept_pine') {
    // Graceful windswept S-curve trunk
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, 46);
    ctx.bezierCurveTo(-18, 22, 18, 6, 12, -26);
    ctx.stroke();

    // Branches
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-6, 14);
    ctx.quadraticCurveTo(-24, 8, -36, 2);
    ctx.moveTo(8, -2);
    ctx.quadraticCurveTo(26, -6, 42, -12);
    ctx.moveTo(10, -24);
    ctx.quadraticCurveTo(18, -36, 30, -38);
    ctx.stroke();

    // Sculpted cloud foliage pads
    const pads = [
      { x: -34, y: 0, rx: 22, ry: 9 },
      { x: 38, y: -12, rx: 25, ry: 10 },
      { x: 8, y: -38, rx: 30, ry: 12 },
      { x: 28, y: -40, rx: 18, ry: 8 },
    ];
    for (const pad of pads) {
      ctx.beginPath();
      ctx.ellipse(pad.x, pad.y, pad.rx, pad.ry, -0.06, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === 'crescent_maple') {
    // Arching autumn maple trunk
    ctx.lineWidth = 8.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(10, 46);
    ctx.bezierCurveTo(22, 18, -4, -14, -28, -24);
    ctx.stroke();

    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(6, 8);
    ctx.quadraticCurveTo(26, -6, 38, -20);
    ctx.moveTo(-12, -14);
    ctx.quadraticCurveTo(-28, -34, -12, -46);
    ctx.stroke();

    // Layered crescent maple canopy clusters
    const clusters = [
      { x: -34, y: -22, r: 17 },
      { x: -20, y: -36, r: 19 },
      { x: -2, y: -44, r: 18 },
      { x: 18, y: -36, r: 16 },
      { x: 34, y: -22, r: 15 },
      { x: -42, y: -6, r: 11 },
    ];
    for (const c of clusters) {
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === 'twin_cedar') {
    // Twin Lantern Cedar — dual vertical cedar spires with tiny garden lantern
    ctx.lineWidth = 7.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-16, 46);
    ctx.quadraticCurveTo(-22, 10, -14, -44);
    ctx.moveTo(16, 46);
    ctx.quadraticCurveTo(22, 16, 18, -28);
    ctx.stroke();

    // Tiered cedar boughs (left taller spire)
    const leftTiers = [
      { y: -44, rx: 14, ry: 7 },
      { y: -28, rx: 22, ry: 8 },
      { y: -10, rx: 26, ry: 9 },
      { y: 8, rx: 22, ry: 8 },
    ];
    for (const t of leftTiers) {
      ctx.beginPath();
      ctx.ellipse(-15, t.y, t.rx, t.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Right spire tiers
    const rightTiers = [
      { y: -28, rx: 13, ry: 6 },
      { y: -12, rx: 20, ry: 8 },
      { y: 6, rx: 24, ry: 8.5 },
    ];
    for (const t of rightTiers) {
      ctx.beginPath();
      ctx.ellipse(18, t.y, t.rx, t.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Miniature stone lantern nestled between twin trunks
    ctx.fillRect(-3, 28, 6, 18);
    ctx.beginPath();
    ctx.moveTo(-10, 28);
    ctx.lineTo(0, 20);
    ctx.lineTo(10, 28);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'weeping_sakura') {
    // Graceful weeping cherry blossom with drooping blossom curtains
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, 46);
    ctx.bezierCurveTo(-18, 12, 8, -12, 4, -36);
    ctx.stroke();

    // Upper blossom dome
    const dome = [
      { x: 0, y: -40, r: 22 },
      { x: -24, y: -30, r: 18 },
      { x: 24, y: -30, r: 18 },
      { x: -38, y: -18, r: 13 },
      { x: 38, y: -18, r: 13 },
    ];
    for (const c of dome) {
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Weeping hanging blossom strands
    ctx.lineWidth = 4.5;
    for (const sx of [-38, -24, -10, 14, 28, 40]) {
      const len = sx === -24 || sx === 28 ? 34 : 24;
      ctx.beginPath();
      ctx.moveTo(sx, -22);
      ctx.quadraticCurveTo(sx + (sx < 0 ? -4 : 4), -22 + len * 0.6, sx, -22 + len);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(sx, -22 + len, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === 'cascade_juniper') {
    // Dramatic Kengai cascading bonsai plunging over the pot rim
    ctx.lineWidth = 8.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, 46);
    ctx.bezierCurveTo(-24, 14, -4, -32, 16, -24);
    ctx.bezierCurveTo(38, -14, 44, 12, 34, 34);
    ctx.stroke();

    const pads = [
      { x: -16, y: -24, rx: 22, ry: 9 },
      { x: 14, y: -32, rx: 24, ry: 10 },
      { x: 38, y: -6, rx: 20, ry: 9 },
      { x: 36, y: 18, rx: 18, ry: 8 },
      { x: 26, y: 36, rx: 14, ry: 7 },
    ];
    for (const p of pads) {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.rx, p.ry, 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === 'spiral_bamboo') {
    // Three sculptural bamboo stalks with crisp leaf clusters
    const stalks = [
      { x: -20, topY: -44, bend: -8 },
      { x: 0, topY: -50, bend: 6 },
      { x: 20, topY: -36, bend: 12 },
    ];
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    for (const s of stalks) {
      ctx.beginPath();
      ctx.moveTo(s.x, 46);
      ctx.quadraticCurveTo(s.x + s.bend, 0, s.x - s.bend * 0.4, s.topY);
      ctx.stroke();
    }
    // Diagonal bamboo leaf blades
    const leaves = [
      { x: -32, y: -34, a: -0.55 },
      { x: -12, y: -44, a: 0.4 },
      { x: -28, y: -12, a: -0.4 },
      { x: 10, y: -48, a: 0.5 },
      { x: -10, y: -26, a: -0.5 },
      { x: 34, y: -28, a: 0.45 },
      { x: 26, y: -8, a: 0.35 },
      { x: 14, y: -18, a: -0.35 },
    ];
    for (const lf of leaves) {
      ctx.save();
      ctx.translate(lf.x, lf.y);
      ctx.rotate(lf.a);
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else {
    // Imperial Pagoda Pine — majestic symmetrical tiered grand master bonsai
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 46);
    ctx.bezierCurveTo(-12, 20, 12, -8, 0, -48);
    ctx.stroke();

    // Five sweeping imperial tiers
    const tiers = [
      { x: 0, y: -48, rx: 18, ry: 8 },
      { x: -16, y: -32, rx: 24, ry: 8.5 },
      { x: 18, y: -22, rx: 25, ry: 8.5 },
      { x: -20, y: -6, rx: 28, ry: 9.5 },
      { x: 22, y: 8, rx: 28, ry: 9.5 },
    ];
    for (const t of tiers) {
      ctx.beginPath();
      ctx.ellipse(t.x, t.y, t.rx, t.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

/**
 * Renders the interactive mechanical camera-iris shutter viewfinder onto a dedicated Canvas.
 */
export function drawIrisViewfinder(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  modal: ApertureModalState,
  time: number
): void {
  ctx.clearRect(0, 0, width, height);

  const cx = width / 2;
  const cy = height / 2;
  const outerR = Math.min(width, height) * 0.44;
  const innerMaxR = outerR * 0.86;

  // Map apertureSize (20..95) to open iris radius
  const openRatio = (modal.currentSize - 15) / 85;
  const irisRadius = innerMaxR * (0.22 + openRatio * 0.72);
  const targetRatio = (modal.targetSize - 15) / 85;
  const targetRadius = innerMaxR * (0.22 + targetRatio * 0.72);

  // 1. Warm backlit shoji paper background inside the lens
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, innerMaxR, 0, Math.PI * 2);
  ctx.clip();

  const paperGrad = ctx.createRadialGradient(cx, cy - 18, 12, cx, cy, innerMaxR);
  paperGrad.addColorStop(0, '#fff9e6');
  paperGrad.addColorStop(0.65, '#f2e0b6');
  paperGrad.addColorStop(1, '#cfa972');
  ctx.fillStyle = paperGrad;
  ctx.fillRect(cx - innerMaxR, cy - innerMaxR, innerMaxR * 2, innerMaxR * 2);

  // Subtle shoji lattice lines
  ctx.strokeStyle = 'rgba(130, 96, 54, 0.14)';
  ctx.lineWidth = 1;
  for (let gx = cx - innerMaxR; gx <= cx + innerMaxR; gx += 34) {
    ctx.beginPath();
    ctx.moveTo(gx, cy - innerMaxR);
    ctx.lineTo(gx, cy + innerMaxR);
    ctx.stroke();
  }
  for (let gy = cy - innerMaxR; gy <= cy + innerMaxR; gy += 34) {
    ctx.beginPath();
    ctx.moveTo(cx - innerMaxR, gy);
    ctx.lineTo(cx + innerMaxR, gy);
    ctx.stroke();
  }

  // Target silhouette ghost positioned at targetAlign
  const targetOffsetX = modal.targetAlign * 0.75;
  const currentOffsetX = modal.currentAlign * 0.75;
  const focus = modal.focusQuality / 100;
  const blurOffset = Math.max(0, (1 - focus) * 14);

  // Faint golden target guide silhouette so beginners see the exact framing target
  ctx.save();
  ctx.translate(cx + targetOffsetX, cy + 4);
  ctx.globalAlpha = 0.22;
  drawBonsaiSilhouette(ctx, modal.silhouette, '#8a5a18', 0.92);
  ctx.restore();

  // Target aperture dashed circle guide
  ctx.save();
  ctx.strokeStyle = modal.focusQuality >= CAPTURE_THRESHOLD ? 'rgba(16, 185, 129, 0.85)' : 'rgba(180, 118, 28, 0.65)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.arc(cx + targetOffsetX * 0.35, cy, targetRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Live focusing silhouette (splits into soft chromatic ghosts when out of focus, snaps razor sharp when aligned!)
  const liveX = cx + currentOffsetX;
  const liveScale = 0.72 + (modal.currentSize / modal.targetSize) * 0.2;

  if (blurOffset > 1.2) {
    ctx.save();
    ctx.translate(liveX - blurOffset, cy + 4);
    ctx.globalAlpha = 0.28;
    drawBonsaiSilhouette(ctx, modal.silhouette, '#0891b2', liveScale);
    ctx.restore();

    ctx.save();
    ctx.translate(liveX + blurOffset, cy + 4);
    ctx.globalAlpha = 0.28;
    drawBonsaiSilhouette(ctx, modal.silhouette, '#d97706', liveScale);
    ctx.restore();
  }

  ctx.save();
  ctx.translate(liveX, cy + 4);
  ctx.globalAlpha = 0.55 + focus * 0.45;
  drawBonsaiSilhouette(ctx, modal.silhouette, '#1c241d', liveScale);
  ctx.restore();

  // 2. Mechanical 8-blade rotating camera iris shutter!
  const bladeCount = 8;
  const bladeTwist = (1 - openRatio) * 0.78;
  for (let i = 0; i < bladeCount; i++) {
    const angle = (i / bladeCount) * Math.PI * 2 + bladeTwist;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    // Each overlapping curved shutter blade
    const bladeGrad = ctx.createLinearGradient(0, -outerR, outerR, 0);
    bladeGrad.addColorStop(0, '#2a332d');
    bladeGrad.addColorStop(0.55, '#3b473f');
    bladeGrad.addColorStop(1, '#1e2520');

    ctx.fillStyle = bladeGrad;
    ctx.strokeStyle = 'rgba(230, 198, 128, 0.36)';
    ctx.lineWidth = 1.4;

    ctx.beginPath();
    ctx.moveTo(irisRadius, -4);
    ctx.quadraticCurveTo(irisRadius + 28, outerR * 0.48, outerR * 1.15, outerR * 0.35);
    ctx.lineTo(outerR * 1.15, -outerR * 0.65);
    ctx.lineTo(irisRadius * 0.75, -outerR * 0.95);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Brass pivot rivet on each blade
    ctx.fillStyle = '#d9b15f';
    ctx.beginPath();
    ctx.arc(irisRadius + 16, 12, 2.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Crisp inner iris rim glow showing focus state
  const ringColor =
    modal.focusQuality >= PERFECT_THRESHOLD
      ? '#34d399'
      : modal.focusQuality >= CAPTURE_THRESHOLD
        ? '#fbbf24'
        : 'rgba(245, 240, 224, 0.5)';
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = modal.focusQuality >= CAPTURE_THRESHOLD ? 3 : 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, irisRadius, 0, Math.PI * 2);
  ctx.stroke();

  // Crosshair alignment reticle in center
  ctx.strokeStyle = modal.focusQuality >= CAPTURE_THRESHOLD ? 'rgba(52, 211, 153, 0.85)' : 'rgba(42, 34, 24, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx + targetOffsetX - 10, cy);
  ctx.lineTo(cx + targetOffsetX + 10, cy);
  ctx.moveTo(cx + targetOffsetX, cy - 10);
  ctx.lineTo(cx + targetOffsetX, cy + 10);
  ctx.stroke();

  // Shutter flash overlay on capture
  if (modal.shutterFlash > 0) {
    ctx.fillStyle = `rgba(255, 252, 238, ${modal.shutterFlash})`;
    ctx.fillRect(cx - innerMaxR, cy - innerMaxR, innerMaxR * 2, innerMaxR * 2);
  }

  ctx.restore();

  // 3. Outer sculpted brass & dark slate aperture lens barrel
  const barrelGrad = ctx.createRadialGradient(cx - 24, cy - 28, outerR * 0.78, cx, cy, outerR);
  barrelGrad.addColorStop(0, '#465249');
  barrelGrad.addColorStop(0.55, '#28312b');
  barrelGrad.addColorStop(1, '#19201b');

  ctx.strokeStyle = barrelGrad;
  ctx.lineWidth = outerR - innerMaxR;
  ctx.beginPath();
  ctx.arc(cx, cy, (outerR + innerMaxR) / 2, 0, Math.PI * 2);
  ctx.stroke();

  // Brass inner & outer bezel accents
  ctx.strokeStyle = '#d8b062';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(216, 176, 98, 0.65)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, innerMaxR, 0, Math.PI * 2);
  ctx.stroke();

  // F-stop precision tick marks around barrel
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const major = i % 3 === 0;
    const r1 = innerMaxR + 4;
    const r2 = innerMaxR + (major ? 12 : 7);
    ctx.strokeStyle = major ? 'rgba(240, 211, 146, 0.85)' : 'rgba(240, 211, 146, 0.35)';
    ctx.lineWidth = major ? 1.8 : 1;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
    ctx.stroke();
  }

  // Pulsing focus-lock jewel indicator at top of bezel
  const lockPulse = 0.7 + Math.sin(time * 8) * 0.3;
  ctx.fillStyle =
    modal.focusQuality >= PERFECT_THRESHOLD
      ? `rgba(52, 211, 153, ${lockPulse})`
      : modal.focusQuality >= CAPTURE_THRESHOLD
        ? '#fbbf24'
        : '#64748b';
  ctx.beginPath();
  ctx.arc(0, -(outerR + innerMaxR) / 2, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1b201c';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.restore();
}
