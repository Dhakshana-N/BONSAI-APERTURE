import { Platform, PlayerState, Rect } from './types';

export const GRAVITY = 1480;
export const MAX_FALL_SPEED = 780;
export const MOVE_ACCEL = 2200;
export const MOVE_DECEL = 2400;
export const AIR_ACCEL = 1650;
export const MAX_RUN_SPEED = 295;
export const JUMP_VELOCITY = -620;
export const COYOTE_TIME = 0.11;
export const JUMP_BUFFER_TIME = 0.12;

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function updateMovingPlatforms(platforms: Platform[], elapsed: number, dt: number): void {
  for (const p of platforms) {
    if (!p.moving) {
      p.vx = 0;
      p.vy = 0;
      continue;
    }
    const prevX = p.x;
    const prevY = p.y;
    const offset = Math.sin(elapsed * p.moving.speed + p.moving.phase) * p.moving.range;
    if (p.moving.axis === 'x') {
      p.x = p.moving.originX + offset;
    } else {
      p.y = p.moving.originY + offset;
    }
    p.vx = dt > 0 ? (p.x - prevX) / dt : 0;
    p.vy = dt > 0 ? (p.y - prevY) / dt : 0;
  }
}

export interface PhysicsStepResult {
  jumped: boolean;
  landed: boolean;
  fellOut: boolean;
}

export function stepPlayerPhysics(
  player: PlayerState,
  platforms: Platform[],
  input: { moveDir: -1 | 0 | 1; jumpJustPressed: boolean; jumpHeld: boolean },
  worldWidth: number,
  worldHeight: number,
  dt: number
): PhysicsStepResult {
  let jumped = false;
  let landed = false;

  const wasGrounded = player.grounded;

  // Horizontal movement with snappy turnaround so pressing Right never drifts Left
  const moveDir = input.moveDir;
  if (moveDir !== 0) {
    player.facing = moveDir > 0 ? 1 : -1;
    const isReversing = player.vx !== 0 && Math.sign(player.vx) !== moveDir;
    const baseAccel = player.grounded ? MOVE_ACCEL : AIR_ACCEL;
    const accel = isReversing ? baseAccel * 3.4 : baseAccel;
    player.vx += moveDir * accel * dt;
    if (Math.abs(player.vx) > MAX_RUN_SPEED) {
      player.vx = Math.sign(player.vx) * MAX_RUN_SPEED;
    }
  } else {
    const decel = player.grounded ? MOVE_DECEL : MOVE_DECEL * 0.55;
    if (Math.abs(player.vx) <= decel * dt) {
      player.vx = 0;
    } else {
      player.vx -= Math.sign(player.vx) * decel * dt;
    }
  }

  // Coyote time and jump buffer
  if (player.grounded) {
    player.coyoteTimer = COYOTE_TIME;
  } else {
    player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
  }

  if (input.jumpJustPressed) {
    player.jumpBufferTimer = JUMP_BUFFER_TIME;
  } else {
    player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
  }

  if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
    player.vy = JUMP_VELOCITY;
    player.grounded = false;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
    player.squashX = 0.8;
    player.squashY = 1.24;
    jumped = true;
  }

  // Variable jump height when releasing jump early
  if (!input.jumpHeld && player.vy < -220) {
    player.vy *= 0.88;
  }

  // Apply gravity
  player.vy = Math.min(MAX_FALL_SPEED, player.vy + GRAVITY * dt);

  // If a rising moving platform moved slightly up into the player's feet before this step,
  // lift the player cleanly onto its top surface BEFORE horizontal collision checks
  if (player.vy >= 0) {
    for (const plat of platforms) {
      if (
        player.x + player.w > plat.x + 2 &&
        player.x < plat.x + plat.w - 2 &&
        player.y + player.h >= plat.y &&
        player.y + player.h <= plat.y + 18 + Math.abs((plat.vy ?? 0) * dt)
      ) {
        player.y = plat.y - player.h;
      }
    }
  }

  // Move horizontally and resolve genuine side-wall X collisions only
  player.x += player.vx * dt;
  if (player.x < 12) {
    player.x = 12;
    player.vx = 0;
  } else if (player.x + player.w > worldWidth - 12) {
    player.x = worldWidth - 12 - player.w;
    player.vx = 0;
  }

  for (const plat of platforms) {
    if (!rectsOverlap(player, plat)) continue;
    // Do not push horizontally if the player is merely grazing the top landing lip of a platform
    const feetDepthIntoTop = player.y + player.h - plat.y;
    if (feetDepthIntoTop <= 14) continue;
    // Thin wooden/stone bridges allow jumping smoothly past their sides without snapping backward
    if ((plat.kind === 'wood' || plat.kind === 'stone') && plat.h <= 30) continue;

    if (player.vx > 0) {
      player.x = plat.x - player.w;
      player.vx = 0;
    } else if (player.vx < 0) {
      player.x = plat.x + plat.w;
      player.vx = 0;
    }
  }

  // Move vertically and resolve Y collisions
  const prevBottom = player.y + player.h;
  player.y += player.vy * dt;
  player.grounded = false;

  for (const plat of platforms) {
    if (rectsOverlap(player, plat)) {
      const topTolerance = 18 + Math.abs((plat.vy ?? 0) * dt);
      if (player.vy >= 0 && prevBottom <= plat.y + topTolerance) {
        player.y = plat.y - player.h;
        player.vy = 0;
        player.grounded = true;
        // Carry player smoothly with moving platform
        if (plat.vx) {
          player.x = Math.max(12, Math.min(worldWidth - 12 - player.w, player.x + plat.vx * dt));
        }
      } else if (player.vy < 0 && plat.kind !== 'wood' && plat.kind !== 'stone') {
        player.y = plat.y + plat.h;
        player.vy = 0;
      }
    }
  }

  if (!wasGrounded && player.grounded) {
    landed = true;
    player.landTimer = 0.14;
    player.squashX = 1.22;
    player.squashY = 0.78;
  }

  // Smooth squash-and-stretch recovery
  player.squashX += (1 - player.squashX) * Math.min(1, dt * 14);
  player.squashY += (1 - player.squashY) * Math.min(1, dt * 14);

  if (player.landTimer > 0) {
    player.landTimer = Math.max(0, player.landTimer - dt);
  }

  // Update animation state
  player.animTime += dt;
  player.scarfWave += dt * (4 + Math.abs(player.vx) * 0.035);
  player.blinkTimer -= dt;
  if (player.blinkTimer <= -0.14) {
    player.blinkTimer = 2.4 + Math.random() * 2.5;
  }

  if (!player.grounded) {
    player.anim = player.vy < 0 ? 'jump' : 'fall';
  } else if (player.landTimer > 0) {
    player.anim = 'land';
  } else if (Math.abs(player.vx) > 210) {
    player.anim = 'run';
  } else if (Math.abs(player.vx) > 15) {
    player.anim = 'walk';
  } else {
    player.anim = 'idle';
  }

  const fellOut = player.y > worldHeight + 40;
  return { jumped, landed, fellOut };
}
