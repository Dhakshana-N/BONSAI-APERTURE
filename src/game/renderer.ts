import { drawColorBarrier, drawBranchObstacle } from './obstacles';
import { drawGardener } from './player';
import {
  ApertureStation,
  BonsaiProp,
  Checkpoint,
  FloatingText,
  GardenFlower,
  LevelDefinition,
  Particle,
  Platform,
  PlayerState,
  Signpost,
} from './types';

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpColor(c1: [number, number, number], c2: [number, number, number], t: number): string {
  const r = Math.round(lerp(c1[0], c2[0], t));
  const g = Math.round(lerp(c1[1], c2[1], t));
  const b = Math.round(lerp(c1[2], c2[2], t));
  return `rgb(${r}, ${g}, ${b})`;
}

export interface RenderContextData {
  level: LevelDefinition;
  player: PlayerState;
  cameraX: number;
  shakeX: number;
  shakeY: number;
  lightRatio: number; // 1.0 (bright morning) -> 0.0 (twilight)
  time: number;
  particles: Particle[];
  floatingTexts: FloatingText[];
  nearApertureId: string | null;
  allCaptured: boolean;
  isTitleDemo: boolean;
}

export function renderGameWorld(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  data: RenderContextData
): void {
  const { level, player, cameraX, shakeX, shakeY, lightRatio, time, particles, floatingTexts } = data;

  // Dynamic sky & warm sunlight fading gracefully as timer decreases
  drawSkyAndSun(ctx, viewW, viewH, lightRatio, cameraX, time);

  // Parallax distant miniature bonsai hills & garden walls
  drawParallaxBackdrop(ctx, viewW, viewH, cameraX, lightRatio);

  // Scale vertically so logical 720px world always fits cleanly in any viewport height
  const scale = viewH / level.worldHeight;
  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(-cameraX + shakeX, shakeY);

  // Koi/pebble garden brook water below terrace gaps
  drawKoiStream(ctx, level.worldWidth, level.worldHeight, time, lightRatio);

  // Background garden bonsai trees, stone lanterns, rocks
  for (const prop of level.props) {
    drawBonsaiProp(ctx, prop, time, lightRatio);
  }

  // Platforms (grass terraces, cedar bridges, stepping stones, pergolas)
  for (const plat of level.platforms) {
    drawPlatform(ctx, plat);
  }

  // Wooden tutorial signposts
  for (const sign of level.signposts) {
    drawSignpost(ctx, sign);
  }

  // Safe checkpoint lanterns
  for (const cp of level.checkpoints) {
    drawCheckpointLantern(ctx, cp, time);
  }

  // Canopy-pruning aperture machines
  for (const ap of level.apertures) {
    drawApertureMachine(ctx, ap, time, data.nearApertureId === ap.id && !data.isTitleDemo);
  }

  // Garden Exit Torii Gate
  drawExitToriiGate(ctx, level.exitGate.x, level.exitGate.y, data.allCaptured, time);

  // Collectible flowers
  for (const fl of level.flowers) {
    if (!fl.collected) {
      drawFlower(ctx, fl, time);
    }
  }

  // Branch obstacles
  for (const br of level.branches) {
    drawBranchObstacle(ctx, br, time);
  }

  // Colour-coded barriers
  for (const b of level.barriers) {
    drawColorBarrier(ctx, b, time);
  }

  // Gardener player character (hidden on pure title camera pan? No, let's show our cute gardener idling in the garden!)
  drawGardener(ctx, player, time);

  // World particles (leaves, petals, dust, sparkles)
  drawParticles(ctx, particles);

  // Floating score popups
  drawFloatingTexts(ctx, floatingTexts);

  ctx.restore();

  // Gradual twilight overlay as garden light fades (with a warm lantern aura around the gardener!)
  if (lightRatio < 0.72) {
    const darkness = Math.min(0.62, (0.72 - lightRatio) * 0.88);
    ctx.save();

    // Warm player spotlight cut-out so gameplay remains crisp even in late dusk
    const px = (player.x + player.w / 2 - cameraX) * scale;
    const py = (player.y + player.h / 2) * scale;
    const duskGrad = ctx.createRadialGradient(px, py, 60 * scale, px, py, 430 * scale);
    duskGrad.addColorStop(0, `rgba(28, 22, 42, ${darkness * 0.18})`);
    duskGrad.addColorStop(0.55, `rgba(24, 22, 46, ${darkness * 0.65})`);
    duskGrad.addColorStop(1, `rgba(18, 20, 42, ${darkness})`);
    ctx.fillStyle = duskGrad;
    ctx.fillRect(0, 0, viewW, viewH);

    ctx.restore();
  }
}

function drawSkyAndSun(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  lightRatio: number,
  cameraX: number,
  time: number
): void {
  // Interpolate Morning -> Golden Hour -> Deep Dusk
  let topColor: string;
  let midColor: string;
  let botColor: string;

  if (lightRatio >= 0.45) {
    const t = (1 - lightRatio) / 0.55; // 0 = bright morning, 1 = golden hour
    topColor = lerpColor([135, 198, 226], [198, 134, 108], t);
    midColor = lerpColor([205, 232, 236], [244, 194, 132], t);
    botColor = lerpColor([248, 242, 212], [250, 222, 162], t);
  } else {
    const t = (0.45 - lightRatio) / 0.45; // 0 = golden hour, 1 = twilight
    topColor = lerpColor([198, 134, 108], [36, 42, 74], t);
    midColor = lerpColor([244, 194, 132], [84, 72, 106], t);
    botColor = lerpColor([250, 222, 162], [148, 102, 104], t);
  }

  const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
  skyGrad.addColorStop(0, topColor);
  skyGrad.addColorStop(0.55, midColor);
  skyGrad.addColorStop(1, botColor);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Sun descending gently toward horizon as light fades
  const sunX = w * 0.76 - cameraX * 0.03;
  const sunY = lerp(h * 0.62, h * 0.17, lightRatio);
  const sunRadius = Math.max(36, Math.min(w, h) * 0.068);

  const halo = ctx.createRadialGradient(sunX, sunY, sunRadius * 0.3, sunX, sunY, sunRadius * 3.2);
  halo.addColorStop(0, `rgba(255, 246, 204, ${0.45 + lightRatio * 0.35})`);
  halo.addColorStop(0.45, `rgba(255, 210, 135, ${0.22})`);
  halo.addColorStop(1, 'rgba(255, 200, 120, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunRadius * 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = lightRatio > 0.3 ? '#fff7d6' : '#ffd29d';
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
  ctx.fill();

  // Soft drifting clouds
  ctx.fillStyle = `rgba(255, 252, 242, ${0.38 + lightRatio * 0.32})`;
  for (let i = 0; i < 5; i++) {
    const cx = (((i * 340 + time * (8 + i * 2) - cameraX * 0.08) % (w + 300)) + (w + 300)) % (w + 300) - 150;
    const cy = h * (0.12 + (i % 3) * 0.09);
    const s = 0.75 + (i % 3) * 0.22;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 56 * s, 18 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 26 * s, cy + 5 * s, 32 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 30 * s, cy + 4 * s, 34 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParallaxBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cameraX: number,
  lightRatio: number
): void {
  // Far misty hills
  ctx.fillStyle = lerpColor([88, 120, 114], [148, 186, 174], lightRatio);
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w + 60; x += 60) {
    const wx = x + cameraX * 0.14;
    const y = h * 0.63 + Math.sin(wx * 0.0024) * 52 + Math.cos(wx * 0.005) * 22;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Midground sculpted bonsai silhouettes & pagoda roofline
  ctx.fillStyle = lerpColor([58, 92, 76], [104, 152, 122], lightRatio);
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w + 40; x += 40) {
    const wx = x + cameraX * 0.28;
    const y = h * 0.73 + Math.sin(wx * 0.0042 + 1.2) * 38 + Math.cos(wx * 0.0085) * 16;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Distant garden bamboo fence & soft misty bonsai tree crowns
  const treeSpacing = 310;
  const startIdx = Math.floor((cameraX * 0.35 - 120) / treeSpacing);
  const endIdx = startIdx + Math.ceil(w / treeSpacing) + 2;
  ctx.fillStyle = lerpColor([42, 74, 58], [76, 126, 92], lightRatio);
  for (let i = startIdx; i <= endIdx; i++) {
    const sx = i * treeSpacing - cameraX * 0.35;
    const baseY = h * 0.78 + Math.sin(i * 2.1) * 14;
    // Trunk
    ctx.fillRect(sx - 5, baseY - 62, 10, 68);
    // Cloud canopies
    ctx.beginPath();
    ctx.ellipse(sx, baseY - 68, 44, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(sx - 28, baseY - 48, 28, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(sx + 28, baseY - 52, 30, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawKoiStream(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  worldH: number,
  time: number,
  lightRatio: number
): void {
  const waterY = worldH - 58;
  const waterGrad = ctx.createLinearGradient(0, waterY, 0, worldH);
  waterGrad.addColorStop(0, lerpColor([38, 86, 104], [84, 174, 198], lightRatio));
  waterGrad.addColorStop(1, lerpColor([22, 54, 70], [48, 124, 152], lightRatio));
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, waterY, worldW, 64);

  // Shimmering water ripples
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.lineWidth = 2;
  for (let x = 40; x < worldW; x += 130) {
    const rx = x + Math.sin(time * 1.8 + x * 0.02) * 14;
    ctx.beginPath();
    ctx.moveTo(rx, waterY + 14);
    ctx.lineTo(rx + 36, waterY + 14);
    ctx.moveTo(rx + 22, waterY + 30);
    ctx.lineTo(rx + 50, waterY + 30);
    ctx.stroke();
  }
}

function drawPlatform(ctx: CanvasRenderingContext2D, p: Platform): void {
  ctx.save();

  if (p.kind === 'grass') {
    // Stone & warm earth terrace foundation
    const earthGrad = ctx.createLinearGradient(p.x, p.y + 18, p.x, p.y + p.h);
    earthGrad.addColorStop(0, '#785a43');
    earthGrad.addColorStop(0.5, '#5c4331');
    earthGrad.addColorStop(1, '#412f22');
    ctx.fillStyle = earthGrad;
    ctx.beginPath();
    ctx.roundRect(p.x, p.y + 12, p.w, p.h - 12, [6, 6, 0, 0]);
    ctx.fill();

    // Subtle stone masonry lines
    ctx.strokeStyle = 'rgba(34, 22, 14, 0.28)';
    ctx.lineWidth = 1.5;
    for (let sx = p.x + 28; sx < p.x + p.w - 20; sx += 56) {
      ctx.beginPath();
      ctx.moveTo(sx, p.y + 24);
      ctx.lineTo(sx, p.y + 52);
      ctx.stroke();
    }

    // Rich moss grass top layer
    const grassGrad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + 24);
    grassGrad.addColorStop(0, '#74b85e');
    grassGrad.addColorStop(0.65, '#4c8e4b');
    grassGrad.addColorStop(1, '#346b3b');
    ctx.fillStyle = grassGrad;
    ctx.beginPath();
    ctx.roundRect(p.x - 3, p.y, p.w + 6, 22, 8);
    ctx.fill();

    // Soft scalloped moss overhang tufts
    ctx.fillStyle = '#438246';
    for (let gx = p.x + 12; gx < p.x + p.w - 12; gx += 26) {
      ctx.beginPath();
      ctx.arc(gx, p.y + 21, 7, 0, Math.PI);
      ctx.fill();
    }

    // Crisp sunlit top edge highlight
    ctx.fillStyle = 'rgba(215, 245, 165, 0.48)';
    ctx.fillRect(p.x + 4, p.y + 2, p.w - 8, 3.5);
  } else if (p.kind === 'wood') {
    // Cedar wooden garden bridge / raft platform
    const woodGrad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
    woodGrad.addColorStop(0, '#b57b4a');
    woodGrad.addColorStop(0.5, '#925d35');
    woodGrad.addColorStop(1, '#6a4023');
    ctx.fillStyle = woodGrad;
    ctx.strokeStyle = '#382112';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, p.h, 6);
    ctx.fill();
    ctx.stroke();

    // Wooden plank joints & brass bolts
    ctx.strokeStyle = 'rgba(48, 26, 12, 0.45)';
    ctx.lineWidth = 1.4;
    for (let px = p.x + 28; px < p.x + p.w - 12; px += 32) {
      ctx.beginPath();
      ctx.moveTo(px, p.y + 2);
      ctx.lineTo(px, p.y + p.h - 2);
      ctx.stroke();
    }

    // Subtle moving-platform brass rail glow if moving
    if (p.moving) {
      ctx.fillStyle = '#f0c467';
      ctx.beginPath();
      ctx.arc(p.x + 12, p.y + p.h / 2, 3, 0, Math.PI * 2);
      ctx.arc(p.x + p.w - 12, p.y + p.h / 2, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Top sunlight rim
    ctx.fillStyle = 'rgba(255, 224, 178, 0.36)';
    ctx.fillRect(p.x + 4, p.y + 2, p.w - 8, 3);
  } else if (p.kind === 'stone') {
    // Moss-rimmed garden stepping slab
    const stoneGrad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
    stoneGrad.addColorStop(0, '#b5b1a5');
    stoneGrad.addColorStop(0.6, '#8f8b80');
    stoneGrad.addColorStop(1, '#68655c');
    ctx.fillStyle = stoneGrad;
    ctx.strokeStyle = '#3e3c36';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, p.h, 9);
    ctx.fill();
    ctx.stroke();

    // Moss patch on left corner
    ctx.fillStyle = '#5c9c53';
    ctx.beginPath();
    ctx.roundRect(p.x + 6, p.y + 1, Math.min(46, p.w * 0.35), 6, 3);
    ctx.fill();
  } else {
    // Pergola decorative wooden roof cap above colour barriers
    ctx.fillStyle = '#6b4228';
    ctx.strokeStyle = '#2d1a0f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x - 10, p.y + p.h);
    ctx.lineTo(p.x + 6, p.y);
    ctx.lineTo(p.x + p.w - 6, p.y);
    ctx.lineTo(p.x + p.w + 10, p.y + p.h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Curved eaves tile accent
    ctx.fillStyle = '#3d4f47';
    ctx.beginPath();
    ctx.roundRect(p.x - 6, p.y - 4, p.w + 12, 10, 4);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawBonsaiProp(
  ctx: CanvasRenderingContext2D,
  prop: BonsaiProp,
  time: number,
  lightRatio: number
): void {
  ctx.save();
  ctx.translate(prop.x, prop.y);
  ctx.scale(prop.scale, prop.scale);

  if (prop.variant === 'rock') {
    ctx.fillStyle = '#8b877d';
    ctx.strokeStyle = '#46443e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-24, 0);
    ctx.quadraticCurveTo(-20, -24, -4, -22);
    ctx.quadraticCurveTo(14, -26, 26, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#5d9b54';
    ctx.beginPath();
    ctx.ellipse(-8, -19, 10, 4, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop.variant === 'stone_lantern') {
    ctx.fillStyle = '#9b978c';
    ctx.strokeStyle = '#47453f';
    ctx.lineWidth = 1.5;
    // Pedestal & column
    ctx.fillRect(-12, -8, 24, 8);
    ctx.strokeRect(-12, -8, 24, 8);
    ctx.fillRect(-5, -36, 10, 28);
    ctx.strokeRect(-5, -36, 10, 28);
    // Lantern firebox
    ctx.fillStyle = lightRatio < 0.65 ? '#fde68a' : '#f3e7c6';
    ctx.fillRect(-9, -50, 18, 14);
    ctx.strokeRect(-9, -50, 18, 14);
    // Warm glow as dusk settles
    if (lightRatio < 0.78) {
      const glow = ctx.createRadialGradient(0, -43, 3, 0, -43, 38);
      glow.addColorStop(0, `rgba(255, 224, 130, ${(0.8 - lightRatio) * 0.7})`);
      glow.addColorStop(1, 'rgba(255, 210, 100, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -43, 38, 0, Math.PI * 2);
      ctx.fill();
    }
    // Roof cap
    ctx.fillStyle = '#807c72';
    ctx.beginPath();
    ctx.moveTo(-17, -50);
    ctx.quadraticCurveTo(0, -64, 17, -50);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Miniature Japanese Bonsai Tree in ceramic tray pot
    const sway = Math.sin(time * 1.6 + prop.x * 0.01) * 2;

    // Ceramic pot
    ctx.fillStyle = prop.variant === 'maple' ? '#4a5568' : '#7c4e38';
    ctx.strokeStyle = '#2d1c13';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-24, -14);
    ctx.lineTo(24, -14);
    ctx.lineTo(18, 0);
    ctx.lineTo(-18, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sculpted gnarled bonsai trunk
    ctx.strokeStyle = '#5c3c26';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.bezierCurveTo(-16, -38, 18, -56, 6 + sway * 0.5, -86);
    ctx.stroke();

    // Branches
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-4, -44);
    ctx.quadraticCurveTo(-24, -52, -32 + sway, -56);
    ctx.moveTo(7, -60);
    ctx.quadraticCurveTo(24, -64, 34 + sway, -68);
    ctx.stroke();

    // Foliage pads by variant
    const palette =
      prop.variant === 'sakura'
        ? ['#f9a8d4', '#f472b6', '#fbcfe8']
        : prop.variant === 'maple'
          ? ['#ea580c', '#dc2626', '#fb923c']
          : ['#3b7a46', '#2e6138', '#5ba35a'];

    const pads = [
      { x: -32 + sway, y: -58, rx: 24, ry: 12, c: palette[1] },
      { x: 34 + sway, y: -70, rx: 26, ry: 13, c: palette[1] },
      { x: 6 + sway, y: -92, rx: 34, ry: 16, c: palette[0] },
      { x: 12 + sway, y: -96, rx: 20, ry: 10, c: palette[2] },
    ];
    for (const pad of pads) {
      ctx.fillStyle = pad.c;
      ctx.beginPath();
      ctx.ellipse(pad.x, pad.y, pad.rx, pad.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawSignpost(ctx: CanvasRenderingContext2D, sign: Signpost): void {
  ctx.save();
  ctx.translate(sign.x, sign.y);

  // Wooden post
  ctx.fillStyle = '#734b2e';
  ctx.strokeStyle = '#311d10';
  ctx.lineWidth = 1.5;
  ctx.fillRect(-3.5, -42, 7, 42);
  ctx.strokeRect(-3.5, -42, 7, 42);

  // Sign board
  ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
  const tw = Math.max(76, ctx.measureText(sign.text).width + 18);
  ctx.fillStyle = '#f2e6cf';
  ctx.strokeStyle = '#5a3a22';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-tw / 2, -62, tw, 24, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#332318';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(sign.text, 0, -50);

  ctx.restore();
}

function drawCheckpointLantern(ctx: CanvasRenderingContext2D, cp: Checkpoint, time: number): void {
  ctx.save();
  ctx.translate(cp.x, cp.y);

  // Stone base & lantern
  ctx.fillStyle = '#8b887e';
  ctx.strokeStyle = '#3d3b36';
  ctx.lineWidth = 1.5;
  ctx.fillRect(-10, -7, 20, 7);
  ctx.fillRect(-4, -30, 8, 23);

  // Illuminated crystal when activated
  const glowColor = cp.activated ? '#fbbf24' : '#cbd5e1';
  if (cp.activated) {
    const pulse = 0.45 + Math.sin(time * 4.5) * 0.15;
    const aura = ctx.createRadialGradient(0, -37, 2, 0, -37, 26);
    aura.addColorStop(0, `rgba(251, 191, 36, ${pulse})`);
    aura.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -37, 26, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = glowColor;
  ctx.fillRect(-7, -43, 14, 13);
  ctx.strokeRect(-7, -43, 14, 13);

  // Roof
  ctx.fillStyle = cp.activated ? '#4c7a57' : '#6c6a63';
  ctx.beginPath();
  ctx.moveTo(-13, -43);
  ctx.lineTo(0, -53);
  ctx.lineTo(13, -43);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawApertureMachine(
  ctx: CanvasRenderingContext2D,
  ap: ApertureStation,
  time: number,
  isNearby: boolean
): void {
  ctx.save();
  ctx.translate(ap.x, ap.y);

  // Brass & cedar stand legs
  ctx.fillStyle = '#5e3c25';
  ctx.strokeStyle = '#291a10';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.lineTo(-10, -34);
  ctx.lineTo(10, -34);
  ctx.lineTo(22, 0);
  ctx.lineTo(14, 0);
  ctx.lineTo(6, -24);
  ctx.lineTo(-6, -24);
  ctx.lineTo(-14, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const lensY = -58;
  const radius = 28;

  // Soft beacon aura when uncaptured or nearby
  if (!ap.captured || isNearby) {
    const pulse = 0.28 + Math.sin(time * 4.5) * 0.14;
    const aura = ctx.createRadialGradient(0, lensY, 8, 0, lensY, 54);
    aura.addColorStop(0, ap.captured ? `rgba(52, 211, 153, ${pulse})` : `rgba(245, 198, 92, ${pulse + 0.12})`);
    aura.addColorStop(1, 'rgba(245, 198, 92, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, lensY, 54, 0, Math.PI * 2);
    ctx.fill();
  }

  // Circular iris aperture housing
  ctx.fillStyle = '#27312a';
  ctx.strokeStyle = ap.captured ? '#34d399' : '#e0b760';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, lensY, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Miniature animated iris blades inside world machine
  const innerR = ap.captured ? 16 : 9 + Math.sin(time * 2.4) * 3.5;
  ctx.fillStyle = ap.captured ? '#d1fae5' : '#fef3c7';
  ctx.beginPath();
  ctx.arc(0, lensY, innerR, 0, Math.PI * 2);
  ctx.fill();

  // 6 tiny rotating blade lines
  ctx.strokeStyle = 'rgba(224, 183, 96, 0.7)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + (ap.captured ? 0.3 : time * 0.5);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * innerR, lensY + Math.sin(a) * innerR);
    ctx.lineTo(Math.cos(a + 0.6) * (radius - 3), lensY + Math.sin(a + 0.6) * (radius - 3));
    ctx.stroke();
  }

  // Checkmark when captured
  if (ap.captured) {
    ctx.strokeStyle = '#059669';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, lensY + 1);
    ctx.lineTo(-1, lensY + 6);
    ctx.lineTo(7, lensY - 5);
    ctx.stroke();
  }

  // Floating interaction prompt when player is near
  if (isNearby && !ap.captured) {
    const bob = Math.sin(time * 6) * 3;
    ctx.fillStyle = '#1f2822';
    ctx.strokeStyle = '#f3c46b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-64, lensY - 62 + bob, 128, 26, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fdf8e6';
    ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('↑ Focus Aperture', 0, lensY - 49 + bob);
  }

  ctx.restore();
}

function drawExitToriiGate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  unlocked: boolean,
  time: number
): void {
  ctx.save();
  ctx.translate(x, y);

  // Soft golden archway aura when unlocked
  if (unlocked) {
    const pulse = 0.35 + Math.sin(time * 4) * 0.14;
    const portal = ctx.createRadialGradient(0, -56, 10, 0, -56, 72);
    portal.addColorStop(0, `rgba(253, 224, 130, ${pulse + 0.25})`);
    portal.addColorStop(0.6, `rgba(110, 231, 183, ${pulse})`);
    portal.addColorStop(1, 'rgba(110, 231, 183, 0)');
    ctx.fillStyle = portal;
    ctx.beginPath();
    ctx.arc(0, -56, 72, 0, Math.PI * 2);
    ctx.fill();
  }

  // Vermilion Japanese Torii Gate pillars
  const woodMain = unlocked ? '#c94332' : '#7c483d';
  ctx.fillStyle = woodMain;
  ctx.strokeStyle = '#331712';
  ctx.lineWidth = 2;

  // Stone bases
  ctx.fillStyle = '#4a4a46';
  ctx.fillRect(-38, -12, 16, 12);
  ctx.fillRect(22, -12, 16, 12);

  // Left & Right columns
  ctx.fillStyle = woodMain;
  ctx.fillRect(-35, -108, 11, 96);
  ctx.strokeRect(-35, -108, 11, 96);
  ctx.fillRect(24, -108, 11, 96);
  ctx.strokeRect(24, -108, 11, 96);

  // Lower crossbeam (Nuki)
  ctx.fillRect(-46, -92, 92, 10);
  ctx.strokeRect(-46, -92, 92, 10);

  // Upper curved lintel (Kasagi)
  ctx.beginPath();
  ctx.moveTo(-58, -112);
  ctx.quadraticCurveTo(0, -104, 58, -112);
  ctx.lineTo(52, -100);
  ctx.quadraticCurveTo(0, -95, -52, -100);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Dark cap along top lintel
  ctx.fillStyle = '#25211f';
  ctx.beginPath();
  ctx.moveTo(-60, -116);
  ctx.quadraticCurveTo(0, -107, 60, -116);
  ctx.lineTo(58, -111);
  ctx.quadraticCurveTo(0, -103, -58, -111);
  ctx.closePath();
  ctx.fill();

  // Central hanging plaque
  ctx.fillStyle = unlocked ? '#fef08a' : '#d6d3cb';
  ctx.fillRect(-10, -103, 20, 16);
  ctx.strokeRect(-10, -103, 20, 16);

  // Status label above gate
  ctx.fillStyle = unlocked ? '#1b3b2b' : '#2b2522';
  ctx.strokeStyle = unlocked ? '#6ee7b7' : '#d4a373';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-48, -142, 96, 22, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = unlocked ? '#d1fae5' : '#f5e7d0';
  ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(unlocked ? 'EXIT OPEN' : 'CAPTURE FIRST', 0, -131);

  ctx.restore();
}

function drawFlower(ctx: CanvasRenderingContext2D, fl: GardenFlower, time: number): void {
  const bob = Math.sin(time * 3.2 + fl.bobPhase) * 4;
  ctx.save();
  ctx.translate(fl.x, fl.y + bob);

  // Soft sunlit glow
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 16);
  glow.addColorStop(0, 'rgba(255, 250, 220, 0.55)');
  glow.addColorStop(1, 'rgba(255, 250, 220, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();

  // 5 blossoms petals
  ctx.fillStyle = fl.color;
  ctx.strokeStyle = 'rgba(42, 26, 24, 0.45)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + time * 0.6;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * 6, Math.sin(a) * 6, 4.6, 3.3, a, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Golden center
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
  for (const pt of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, pt.alpha));
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rotation);

    if (pt.kind === 'leaf' || pt.kind === 'petal') {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, pt.size, pt.size * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.kind === 'ring') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawFloatingTexts(ctx: CanvasRenderingContext2D, texts: FloatingText[]): void {
  for (const ft of texts) {
    const ratio = ft.life / ft.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.min(1, ratio * 1.5);
    ctx.font = '700 15px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(20, 26, 20, 0.85)';
    ctx.lineWidth = 3.5;
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }
}
