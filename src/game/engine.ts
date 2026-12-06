import { CAPTURE_THRESHOLD, evaluateApertureFocus, PERFECT_THRESHOLD } from './aperture';
import { SoundEngine } from './audio';
import { createLevel } from './levels';
import { isBarrierDangerous, updateBarriers, updateBranchObstacles } from './obstacles';
import { rectsOverlap, stepPlayerPhysics, updateMovingPlatforms } from './physics';
import { createPlayer } from './player';
import { renderGameWorld } from './renderer';
import {
  ApertureModalState,
  FloatingText,
  GameState,
  LevelDefinition,
  LevelId,
  Particle,
  PlayerState,
  ScoreBreakdown,
  TOTAL_LEVELS,
  UISnapshot,
} from './types';

export type SnapshotListener = (snapshot: UISnapshot) => void;

// Safe fallback for environments where CanvasRenderingContext2D.roundRect is unavailable
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (
    x: number,
    y: number,
    w: number,
    h: number,
    radii?: number | DOMPointInit | Iterable<number | DOMPointInit>
  ) {
    const r = typeof radii === 'number' ? radii : Array.isArray(radii) ? Number(radii[0] ?? 0) : 0;
    const rad = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    this.moveTo(x + rad, y);
    this.arcTo(x + w, y, x + w, y + h, rad);
    this.arcTo(x + w, y + h, x, y + h, rad);
    this.arcTo(x, y + h, x, y, rad);
    this.arcTo(x, y, x + w, y, rad);
    this.closePath();
  };
}

export class BonsaiGameEngine {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private rafId: number | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private lastTimestamp: number = 0;

  private sound = new SoundEngine();
  private listeners = new Set<SnapshotListener>();

  private gameState: GameState = GameState.START;
  private returnStateFromHelp: GameState = GameState.START;

  private level: LevelDefinition = createLevel(1);
  private player: PlayerState = createPlayer(this.level.spawn);

  private elapsed: number = 0;
  private levelElapsed: number = 0;
  private timeLeft: number = 120;
  private lives: number = 3;
  private readonly maxLives: number = 3;

  private totalScore: number = 0;
  private scoreAtLevelStart: number = 0;
  private levelScore: ScoreBreakdown = {
    captures: 0,
    perfectBonuses: 0,
    flowers: 0,
    levelClearBonus: 0,
    total: 0,
  };

  private cameraX: number = 0;
  private shakeTime: number = 0;
  private shakeIntensity: number = 0;
  private hitstopTimer: number = 0;

  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private leafSpawnAcc: number = 0;

  private nearApertureId: string | null = null;
  private warningBanner: string | null = null;
  private warningTimer: number = 0;
  private gameOverReason: 'time' | 'lives' | null = null;

  private apertureModal: ApertureModalState | null = null;
  private apertureCloseTimer: number = 0;

  // Input state: separate held vs edge-triggered with last-pressed horizontal priority
  private heldKeys = new Set<'left' | 'right' | 'up' | 'down' | 'jump'>();
  private lastHorizontalDir: -1 | 1 = 1;
  private touchHeld = {
    left: false,
    right: false,
    jump: false,
  };
  private jumpJustPressed: boolean = false;
  private interactJustPressed: boolean = false;
  private captureJustPressed: boolean = false;

  private lastEmitTime: number = 0;
  private lastEmittedSecond: number = -1;

  constructor() {
    this.seedAmbientLeaves();
  }

  public mount(canvas: HTMLCanvasElement): () => void {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.resizeCanvas();

    if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
      this.resizeObserver = new ResizeObserver(() => this.resizeCanvas());
      this.resizeObserver.observe(canvas.parentElement);
    }

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('contextmenu', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
    this.emitSnapshot(true);

    return () => {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      if (this.resizeObserver) {
        this.resizeObserver.disconnect();
        this.resizeObserver = null;
      }
      window.removeEventListener('resize', this.handleResize);
      window.removeEventListener('keydown', this.handleKeyDown);
      window.removeEventListener('keyup', this.handleKeyUp);
      window.removeEventListener('blur', this.handleBlur);
      window.removeEventListener('contextmenu', this.handleBlur);
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
      this.sound.stopMusic();
      this.canvas = null;
      this.ctx = null;
    };
  }

  public subscribe(listener: SnapshotListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): UISnapshot {
    const capturedCount = this.level.apertures.filter((a) => a.captured).length;
    const flowersCollected = this.level.flowers.filter((f) => f.collected).length;
    const nearStation = this.nearApertureId
      ? this.level.apertures.find((a) => a.id === this.nearApertureId) ?? null
      : null;

    return {
      gameState: this.gameState,
      levelId: this.level.id,
      levelName: this.level.name,
      score: this.totalScore,
      levelScore: { ...this.levelScore },
      timeLeft: Math.max(0, Math.ceil(this.timeLeft)),
      maxTime: this.level.timeLimit,
      lightRatio: Math.max(0, Math.min(1, this.timeLeft / this.level.timeLimit)),
      lives: this.lives,
      maxLives: this.maxLives,
      capturedCount,
      totalTargets: this.level.apertures.length,
      flowersCollected,
      totalFlowers: this.level.flowers.length,
      muted: this.sound.isMuted(),
      nearApertureId: nearStation && !nearStation.captured ? nearStation.id : null,
      nearApertureLabel: nearStation && !nearStation.captured ? nearStation.label : null,
      warningBanner: this.warningBanner,
      gameOverReason: this.gameOverReason,
      apertureModal: this.apertureModal ? { ...this.apertureModal } : null,
    };
  }

  private emitSnapshot(force: boolean = false): void {
    const now = performance.now();
    if (!force && now - this.lastEmitTime < 45) return;
    this.lastEmitTime = now;
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  // --- Public UI Actions ---

  public startLevel(levelId: LevelId, carryScore: boolean = false): void {
    this.sound.unlock();
    this.sound.startMusic();

    if (!carryScore) {
      this.totalScore = 0;
      this.scoreAtLevelStart = 0;
    } else {
      this.scoreAtLevelStart = this.totalScore;
    }

    this.loadLevelInternal(levelId);
    this.gameState = GameState.PLAYING;
    this.emitSnapshot(true);
  }

  public restartCurrentLevel(): void {
    this.sound.unlock();
    this.sound.startMusic();
    this.totalScore = this.scoreAtLevelStart;
    this.loadLevelInternal(this.level.id);
    this.gameState = GameState.PLAYING;
    this.emitSnapshot(true);
  }

  public startNextLevel(): void {
    if (this.level.id < TOTAL_LEVELS) {
      this.startLevel((this.level.id + 1) as LevelId, true);
    } else {
      this.startLevel(1, false);
    }
  }

  public goToStartScreen(): void {
    this.apertureModal = null;
    this.warningBanner = null;
    this.gameState = GameState.START;
    this.loadLevelInternal(1);
    this.emitSnapshot(true);
  }

  public openHowToPlay(): void {
    this.returnStateFromHelp = this.gameState === GameState.PAUSED ? GameState.PAUSED : GameState.START;
    this.gameState = GameState.HOW_TO_PLAY;
    this.emitSnapshot(true);
  }

  public closeHowToPlay(): void {
    this.gameState = this.returnStateFromHelp;
    this.emitSnapshot(true);
  }

  public openLevelSelect(): void {
    this.gameState = GameState.LEVEL_SELECT;
    this.emitSnapshot(true);
  }

  public closeLevelSelect(): void {
    this.gameState = GameState.START;
    this.emitSnapshot(true);
  }

  public togglePause(): void {
    if (this.gameState === GameState.PLAYING) {
      if (this.apertureModal) {
        this.closeApertureModal();
        return;
      }
      this.gameState = GameState.PAUSED;
      this.clearHeldInputs();
      this.emitSnapshot(true);
    } else if (this.gameState === GameState.PAUSED) {
      this.gameState = GameState.PLAYING;
      this.emitSnapshot(true);
    }
  }

  public toggleSound(): void {
    this.sound.unlock();
    this.sound.toggleMute();
    this.emitSnapshot(true);
  }

  // --- Touch Control Hooks ---

  public setTouchLeft(pressed: boolean): void {
    this.sound.unlock();
    this.touchHeld.left = pressed;
    if (pressed) {
      this.touchHeld.right = false;
      this.lastHorizontalDir = -1;
    }
  }

  public setTouchRight(pressed: boolean): void {
    this.sound.unlock();
    this.touchHeld.right = pressed;
    if (pressed) {
      this.touchHeld.left = false;
      this.lastHorizontalDir = 1;
    }
  }

  public setTouchJump(pressed: boolean): void {
    this.sound.unlock();
    if (pressed && !this.touchHeld.jump) {
      this.jumpJustPressed = true;
    }
    this.touchHeld.jump = pressed;
  }

  public triggerInteract(): void {
    this.sound.unlock();
    this.interactJustPressed = true;
  }

  public triggerCaptureAction(): void {
    this.sound.unlock();
    if (this.apertureModal && this.apertureModal.active) {
      this.attemptApertureCapture();
    } else {
      this.interactJustPressed = true;
    }
  }

  // --- Aperture Mechanism Controls ---

  public openApertureStation(stationId: string): void {
    const station = this.level.apertures.find((a) => a.id === stationId);
    if (!station || station.captured) return;

    this.clearHeldInputs();
    // Start deliberately offset so the player clearly adjusts size & alignment
    const initialSize = station.targetSize > 55 ? 28 : 86;
    const initialAlign = station.targetAlign >= 0 ? -42 : 42;
    const evaluation = evaluateApertureFocus(
      initialSize,
      station.targetSize,
      initialAlign,
      station.targetAlign
    );

    this.apertureModal = {
      active: true,
      stationId: station.id,
      label: station.label,
      silhouette: station.silhouette,
      currentSize: initialSize,
      targetSize: station.targetSize,
      currentAlign: initialAlign,
      targetAlign: station.targetAlign,
      focusQuality: evaluation.focusQuality,
      feedbackText: null,
      feedbackTone: null,
      shutterFlash: 0,
      capturedSuccess: false,
    };
    this.apertureCloseTimer = 0;
    this.sound.playApertureTick(evaluation.focusQuality / 100);
    this.emitSnapshot(true);
  }

  public closeApertureModal(): void {
    if (!this.apertureModal) return;
    this.apertureModal = null;
    this.apertureCloseTimer = 0;
    this.clearHeldInputs();
    this.emitSnapshot(true);
  }

  public setApertureSize(size: number): void {
    if (!this.apertureModal || this.apertureModal.capturedSuccess) return;
    const clamped = Math.max(20, Math.min(95, size));
    if (Math.abs(clamped - this.apertureModal.currentSize) < 0.05) return;
    this.apertureModal.currentSize = clamped;
    this.recalculateAperture();
  }

  public setApertureAlign(align: number): void {
    if (!this.apertureModal || this.apertureModal.capturedSuccess) return;
    const clamped = Math.max(-75, Math.min(75, align));
    if (Math.abs(clamped - this.apertureModal.currentAlign) < 0.05) return;
    this.apertureModal.currentAlign = clamped;
    this.recalculateAperture();
  }

  public nudgeAperture(dSize: number, dAlign: number): void {
    if (!this.apertureModal || this.apertureModal.capturedSuccess) return;
    this.apertureModal.currentSize = Math.max(20, Math.min(95, this.apertureModal.currentSize + dSize));
    this.apertureModal.currentAlign = Math.max(-75, Math.min(75, this.apertureModal.currentAlign + dAlign));
    this.recalculateAperture();
  }

  private recalculateAperture(): void {
    if (!this.apertureModal) return;
    const evalResult = evaluateApertureFocus(
      this.apertureModal.currentSize,
      this.apertureModal.targetSize,
      this.apertureModal.currentAlign,
      this.apertureModal.targetAlign
    );
    this.apertureModal.focusQuality = evalResult.focusQuality;
    if (this.apertureModal.feedbackTone === 'warn') {
      this.apertureModal.feedbackText = null;
      this.apertureModal.feedbackTone = null;
    }
    this.sound.playApertureTick(evalResult.focusQuality / 100);
    this.emitSnapshot(false);
  }

  public attemptApertureCapture(): void {
    if (!this.apertureModal || this.apertureModal.capturedSuccess) return;

    const modal = this.apertureModal;
    const evalResult = evaluateApertureFocus(
      modal.currentSize,
      modal.targetSize,
      modal.currentAlign,
      modal.targetAlign
    );

    if (evalResult.focusQuality >= CAPTURE_THRESHOLD) {
      const station = this.level.apertures.find((a) => a.id === modal.stationId);
      const isPerfect = evalResult.focusQuality >= PERFECT_THRESHOLD;

      if (station && !station.captured) {
        station.captured = true;
        station.perfectCapture = isPerfect;

        this.levelScore.captures += 100;
        this.totalScore += 100;

        if (isPerfect) {
          this.levelScore.perfectBonuses += 50;
          this.totalScore += 50;
        }
        this.levelScore.total =
          this.levelScore.captures +
          this.levelScore.perfectBonuses +
          this.levelScore.flowers +
          this.levelScore.levelClearBonus;

        this.spawnBurst(station.x, station.y - 58, '#fde68a', 24, 'sparkle');
        this.spawnFloatingText(
          station.x,
          station.y - 98,
          isPerfect ? 'PERFECT! +150' : 'CAPTURED! +100',
          '#6ee7b7'
        );
      }

      modal.capturedSuccess = true;
      modal.shutterFlash = 1;
      modal.feedbackText = 'PERFECT CAPTURE!';
      modal.feedbackTone = 'success';
      this.apertureCloseTimer = 1.15;
      this.sound.playCaptureSuccess(isPerfect);
      this.emitSnapshot(true);
    } else {
      modal.feedbackText = 'ADJUST YOUR APERTURE!';
      modal.feedbackTone = 'warn';
      this.sound.playCaptureFail();
      this.emitSnapshot(true);
    }
  }

  // --- Internal Level Setup & Reset ---

  private loadLevelInternal(levelId: LevelId): void {
    this.level = createLevel(levelId);
    this.player = createPlayer(this.level.spawn);
    this.timeLeft = this.level.timeLimit;
    this.levelElapsed = 0;
    this.lives = this.maxLives;
    this.levelScore = {
      captures: 0,
      perfectBonuses: 0,
      flowers: 0,
      levelClearBonus: 0,
      total: 0,
    };
    this.cameraX = 0;
    this.shakeTime = 0;
    this.hitstopTimer = 0;
    this.nearApertureId = null;
    this.warningBanner = null;
    this.warningTimer = 0;
    this.gameOverReason = null;
    this.apertureModal = null;
    this.apertureCloseTimer = 0;
    this.floatingTexts = [];
    this.clearHeldInputs();
    this.seedAmbientLeaves();
  }

  private clearHeldInputs(): void {
    this.heldKeys.clear();
    this.touchHeld.left = false;
    this.touchHeld.right = false;
    this.touchHeld.jump = false;
    this.jumpJustPressed = false;
    this.interactJustPressed = false;
    this.captureJustPressed = false;
  }

  private seedAmbientLeaves(): void {
    this.particles = [];
    for (let i = 0; i < 28; i++) {
      this.particles.push(this.makeFallingLeaf(Math.random() * 2400, Math.random() * 640));
    }
  }

  private makeFallingLeaf(x: number, y: number): Particle {
    const colors = ['#f9a8d4', '#fbcfe8', '#86efac', '#fdba74', '#f87171'];
    const isPetal = Math.random() < 0.6;
    return {
      x,
      y,
      vx: -14 - Math.random() * 22,
      vy: 24 + Math.random() * 26,
      size: isPetal ? 4.5 + Math.random() * 3 : 6 + Math.random() * 3.5,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 0.72 + Math.random() * 0.25,
      life: 14,
      maxLife: 14,
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 2.4,
      kind: isPetal ? 'petal' : 'leaf',
    };
  }

  private spawnBurst(x: number, y: number, color: string, count: number, kind: Particle['kind']): void {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const speed = 55 + Math.random() * 145;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        size: kind === 'dust' ? 3 + Math.random() * 3 : 3.5 + Math.random() * 3.5,
        color,
        alpha: 1,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 6,
        kind,
      });
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 1.15,
      maxLife: 1.15,
    });
  }

  // --- Event Handlers ---

  private handleResize = (): void => {
    this.resizeCanvas();
  };

  private resizeCanvas(): void {
    if (!this.canvas) return;
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = parent.getBoundingClientRect();
    this.canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    this.canvas.height = Math.max(1, Math.floor(rect.height * dpr));
  }

  private handleBlur = (): void => {
    this.clearHeldInputs();
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.clearHeldInputs();
    }
  };

  private mapKeyToAction(e: KeyboardEvent): 'left' | 'right' | 'up' | 'down' | 'jump' | null {
    const code = e.code;
    const key = e.key;
    if (code === 'ArrowLeft' || key === 'ArrowLeft' || code === 'KeyA' || key === 'a' || key === 'A') {
      return 'left';
    }
    if (code === 'ArrowRight' || key === 'ArrowRight' || code === 'KeyD' || key === 'd' || key === 'D') {
      return 'right';
    }
    if (code === 'ArrowUp' || key === 'ArrowUp' || code === 'KeyW' || key === 'w' || key === 'W') {
      return 'up';
    }
    if (code === 'ArrowDown' || key === 'ArrowDown' || code === 'KeyS' || key === 's' || key === 'S') {
      return 'down';
    }
    if (code === 'Space' || key === ' ') {
      return 'jump';
    }
    return null;
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    const key = e.key;
    const action = this.mapKeyToAction(e);

    // Prevent page scrolling or focused-button re-triggering with game keys
    if (
      action === 'left' ||
      action === 'right' ||
      action === 'up' ||
      action === 'down' ||
      action === 'jump'
    ) {
      e.preventDefault();
    }

    this.sound.unlock();

    if (this.gameState === GameState.START) {
      if (code === 'Enter' || key === 'Enter' || action === 'jump') {
        this.startLevel(1, false);
      }
      return;
    }

    if (this.gameState === GameState.HOW_TO_PLAY) {
      if (code === 'Escape' || key === 'Escape') this.closeHowToPlay();
      return;
    }

    if (this.gameState === GameState.LEVEL_SELECT) {
      if (code === 'Escape' || key === 'Escape') this.closeLevelSelect();
      return;
    }

    if (code === 'Escape' || key === 'Escape') {
      if (this.gameState === GameState.PLAYING || this.gameState === GameState.PAUSED) {
        this.togglePause();
      }
      return;
    }

    if (this.gameState !== GameState.PLAYING) return;

    if (action) {
      if (!this.heldKeys.has(action)) {
        if (action === 'jump') this.jumpJustPressed = true;
        if (action === 'up') this.interactJustPressed = true;
        if (action === 'left') this.lastHorizontalDir = -1;
        if (action === 'right') this.lastHorizontalDir = 1;
      }
      this.heldKeys.add(action);
    }

    if (!e.repeat && (code === 'KeyE' || key === 'e' || key === 'E' || (this.apertureModal && (code === 'Enter' || key === 'Enter')))) {
      this.captureJustPressed = true;
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    const action = this.mapKeyToAction(e);
    if (action) {
      this.heldKeys.delete(action);
    }
  };

  // --- Main Game Loop ---

  private loop = (timestamp: number): void => {
    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(Math.max(rawDt, 0), 0.05);

    this.elapsed += dt;
    this.update(dt);
    this.render();

    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number): void {
    // Update ambient falling leaves in all screens
    this.updateParticles(dt);

    if (
      this.gameState === GameState.START ||
      this.gameState === GameState.HOW_TO_PLAY ||
      this.gameState === GameState.LEVEL_SELECT
    ) {
      // Gentle scenic camera pan on Start Screen
      updateBarriers(this.level.barriers, this.elapsed, dt);
      updateBranchObstacles(this.level.branches, this.elapsed);
      const maxPan = Math.max(0, this.level.worldWidth - 1100);
      this.cameraX = (Math.sin(this.elapsed * 0.14 - Math.PI / 2) * 0.5 + 0.5) * Math.min(900, maxPan);
      return;
    }

    if (this.gameState !== GameState.PLAYING) {
      return;
    }

    // Brief simulation hitstop on heavy impacts
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.updateShake(dt);
      return;
    }

    this.levelElapsed += dt;

    // Countdown timer & gradual light fade
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    const wholeSec = Math.ceil(this.timeLeft);
    if (wholeSec !== this.lastEmittedSecond) {
      this.lastEmittedSecond = wholeSec;
      this.emitSnapshot(true);
    }

    if (this.timeLeft <= 0) {
      this.triggerGameOver('time');
      return;
    }

    // Update warning banner decay
    if (this.warningTimer > 0) {
      this.warningTimer = Math.max(0, this.warningTimer - dt);
      if (this.warningTimer === 0 && this.warningBanner !== null) {
        this.warningBanner = null;
        this.emitSnapshot(true);
      }
    }

    // Update world hazards & moving platforms
    updateMovingPlatforms(this.level.platforms, this.levelElapsed, dt);
    updateBarriers(this.level.barriers, this.levelElapsed, dt);
    updateBranchObstacles(this.level.branches, this.levelElapsed);
    this.updateShake(dt);

    // If Aperture Mechanism overlay is active, handle iris adjustments
    if (this.apertureModal && this.apertureModal.active) {
      this.updateApertureModal(dt);
      this.jumpJustPressed = false;
      this.interactJustPressed = false;
      this.captureJustPressed = false;
      return;
    }

    // Normal platformer movement & physics
    if (this.player.invulnTimer > 0) {
      this.player.invulnTimer = Math.max(0, this.player.invulnTimer - dt);
    }

    const left = this.heldKeys.has('left') || this.touchHeld.left;
    const right = this.heldKeys.has('right') || this.touchHeld.right;
    const jumpHeld = this.heldKeys.has('jump') || this.touchHeld.jump;

    // Last-pressed horizontal direction wins if both keys overlap briefly
    let moveDir: -1 | 0 | 1 = 0;
    if (left && right) {
      moveDir = this.lastHorizontalDir;
    } else if (right) {
      moveDir = 1;
    } else if (left) {
      moveDir = -1;
    }

    const phys = stepPlayerPhysics(
      this.player,
      this.level.platforms,
      {
        moveDir,
        jumpJustPressed: this.jumpJustPressed,
        jumpHeld,
      },
      this.level.worldWidth,
      this.level.worldHeight,
      dt
    );

    if (phys.jumped) {
      this.sound.playJump();
      this.spawnBurst(this.player.x + this.player.w / 2, this.player.y + this.player.h, '#e6dec8', 6, 'dust');
    }

    if (phys.landed) {
      this.sound.playLand();
      this.spawnBurst(this.player.x + this.player.w / 2, this.player.y + this.player.h, '#d5ccb4', 5, 'dust');
    }

    if (phys.fellOut) {
      this.damagePlayer('Fell into the koi brook! Respawning at safe lantern.');
    }

    // Checkpoints activation
    for (const cp of this.level.checkpoints) {
      const dist = Math.hypot(this.player.x + this.player.w / 2 - cp.x, this.player.y + this.player.h - cp.y);
      if (dist < 64) {
        if (!cp.activated) {
          cp.activated = true;
          this.spawnBurst(cp.x, cp.y - 36, '#fde68a', 12, 'sparkle');
          this.spawnFloatingText(cp.x, cp.y - 62, 'Safe Lantern Lit', '#fde68a');
        }
        this.player.safePos = { x: cp.x - this.player.w / 2, y: cp.y - this.player.h - 4 };
      }
    }

    // Flower collection (+10 pts each)
    const pCenterX = this.player.x + this.player.w / 2;
    const pCenterY = this.player.y + this.player.h / 2;
    for (const fl of this.level.flowers) {
      if (fl.collected) continue;
      if (Math.hypot(pCenterX - fl.x, pCenterY - fl.y) < 30) {
        fl.collected = true;
        this.levelScore.flowers += 10;
        this.totalScore += 10;
        this.levelScore.total =
          this.levelScore.captures +
          this.levelScore.perfectBonuses +
          this.levelScore.flowers +
          this.levelScore.levelClearBonus;
        this.sound.playFlower();
        this.spawnBurst(fl.x, fl.y, fl.color, 10, 'sparkle');
        this.spawnFloatingText(fl.x, fl.y - 16, '+10', '#fef08a');
        this.emitSnapshot(true);
      }
    }

    // Check nearby Aperture Station interaction
    let foundNear: string | null = null;
    for (const ap of this.level.apertures) {
      const dx = Math.abs(pCenterX - ap.x);
      const dy = Math.abs(this.player.y + this.player.h - ap.y);
      if (dx < 58 && dy < 44) {
        foundNear = ap.id;
        break;
      }
    }
    if (foundNear !== this.nearApertureId) {
      this.nearApertureId = foundNear;
      this.emitSnapshot(true);
    }

    if ((this.interactJustPressed || this.captureJustPressed) && foundNear) {
      const station = this.level.apertures.find((a) => a.id === foundNear);
      if (station && !station.captured) {
        this.openApertureStation(station.id);
      }
    }

    // Check Color-Coded Barrier collisions
    if (this.player.invulnTimer <= 0) {
      for (const b of this.level.barriers) {
        const barrierRect = { x: b.x + 3, y: b.y + 6, w: b.w - 6, h: b.h - 10 };
        if (rectsOverlap(this.player, barrierRect) && isBarrierDangerous(b)) {
          this.damagePlayer('Barrier Warning! Wait for the Cyan (Safe) phase.');
          break;
        }
      }
    }

    // Check Branch Obstacle collisions (slightly forgiving inner hitbox for fair game feel)
    if (this.player.invulnTimer <= 0) {
      for (const br of this.level.branches) {
        const inset = 6;
        const brRect = {
          x: br.x + inset,
          y: br.y + inset,
          w: Math.max(10, br.w - inset * 2),
          h: Math.max(10, br.h - inset * 2),
        };
        if (rectsOverlap(this.player, brRect)) {
          this.damagePlayer('Watch out for overgrowing thorny branches!');
          break;
        }
      }
    }

    // Check Exit Torii Gate completion
    const gateDistX = Math.abs(pCenterX - this.level.exitGate.x);
    const gateDistY = Math.abs(this.player.y + this.player.h - this.level.exitGate.y);
    if (gateDistX < 46 && gateDistY < 48) {
      const allCaptured = this.level.apertures.every((a) => a.captured);
      if (allCaptured) {
        this.completeCurrentLevel();
      } else if (!this.warningBanner) {
        const remaining = this.level.apertures.filter((a) => !a.captured).length;
        this.showWarning(
          remaining === 1
            ? 'Capture the remaining silhouette before exiting!'
            : `Capture ${remaining} silhouettes before exiting!`
        );
      }
    }

    // Smooth camera tracking with slight directional look-ahead
    if (this.canvas) {
      const scale = this.canvas.height / this.level.worldHeight;
      const logicalViewW = this.canvas.width / scale;
      const targetCam = this.player.x + this.player.w / 2 + this.player.facing * 70 - logicalViewW * 0.44;
      const clampedTarget = Math.max(0, Math.min(Math.max(0, this.level.worldWidth - logicalViewW), targetCam));
      this.cameraX += (clampedTarget - this.cameraX) * Math.min(1, dt * 6.5);
    }

    // Clear one-shot edge triggers
    this.jumpJustPressed = false;
    this.interactJustPressed = false;
    this.captureJustPressed = false;
  }

  private updateApertureModal(dt: number): void {
    const modal = this.apertureModal;
    if (!modal) return;

    if (modal.shutterFlash > 0) {
      modal.shutterFlash = Math.max(0, modal.shutterFlash - dt * 2.6);
      this.emitSnapshot(false);
    }

    if (modal.capturedSuccess) {
      this.apertureCloseTimer -= dt;
      if (this.apertureCloseTimer <= 0) {
        this.closeApertureModal();
      }
      return;
    }

    // Smooth continuous keyboard adjustment inside aperture modal
    const sizeSpeed = 44;
    const alignSpeed = 58;
    let changed = false;

    if (this.heldKeys.has('up')) {
      modal.currentSize = Math.min(95, modal.currentSize + sizeSpeed * dt);
      changed = true;
    }
    if (this.heldKeys.has('down')) {
      modal.currentSize = Math.max(20, modal.currentSize - sizeSpeed * dt);
      changed = true;
    }
    if (this.heldKeys.has('left') && !this.heldKeys.has('right')) {
      modal.currentAlign = Math.max(-75, modal.currentAlign - alignSpeed * dt);
      changed = true;
    } else if (this.heldKeys.has('right') && !this.heldKeys.has('left')) {
      modal.currentAlign = Math.min(75, modal.currentAlign + alignSpeed * dt);
      changed = true;
    } else if (this.heldKeys.has('left') && this.heldKeys.has('right')) {
      modal.currentAlign = Math.max(
        -75,
        Math.min(75, modal.currentAlign + this.lastHorizontalDir * alignSpeed * dt)
      );
      changed = true;
    }

    if (changed) {
      this.recalculateAperture();
    }

    if (this.captureJustPressed) {
      this.attemptApertureCapture();
    }
  }

  private damagePlayer(message: string): void {
    this.lives = Math.max(0, this.lives - 1);
    this.sound.playBarrierWarning();
    this.hitstopTimer = 0.055;
    this.shakeTime = 0.28;
    this.shakeIntensity = 8;

    this.spawnBurst(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2, '#fca5a5', 14, 'sparkle');

    if (this.lives <= 0) {
      this.triggerGameOver('lives');
      return;
    }

    this.showWarning(message);
    // Respawn cleanly at nearest safe stone checkpoint
    this.player.x = this.player.safePos.x;
    this.player.y = this.player.safePos.y;
    this.player.vx = 0;
    this.player.vy = -120;
    this.player.invulnTimer = 1.6;
    this.emitSnapshot(true);
  }

  private showWarning(text: string): void {
    this.warningBanner = text;
    this.warningTimer = 2.6;
    this.emitSnapshot(true);
  }

  private completeCurrentLevel(): void {
    this.levelScore.levelClearBonus = 200;
    this.totalScore += 200;
    this.levelScore.total =
      this.levelScore.captures +
      this.levelScore.perfectBonuses +
      this.levelScore.flowers +
      this.levelScore.levelClearBonus;

    this.sound.playLevelComplete();
    this.clearHeldInputs();
    this.spawnBurst(this.level.exitGate.x, this.level.exitGate.y - 60, '#fde68a', 30, 'sparkle');

    if (this.level.id < TOTAL_LEVELS) {
      this.gameState = GameState.LEVEL_COMPLETED;
    } else {
      this.gameState = GameState.FINAL_VICTORY;
    }
    this.emitSnapshot(true);
  }

  private triggerGameOver(reason: 'time' | 'lives'): void {
    this.gameOverReason = reason;
    this.apertureModal = null;
    this.gameState = GameState.GAME_OVER;
    this.clearHeldInputs();
    this.sound.playGameOver();
    this.emitSnapshot(true);
  }

  private updateShake(dt: number): void {
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
    }
  }

  private updateParticles(dt: number): void {
    // Spawn falling garden leaves & sakura petals continuously
    this.leafSpawnAcc += dt;
    if (this.leafSpawnAcc > 0.24 && this.particles.length < 75) {
      this.leafSpawnAcc = 0;
      const spawnX = this.cameraX + Math.random() * 1450;
      this.particles.push(this.makeFallingLeaf(spawnX, -15));
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.kind === 'leaf' || pt.kind === 'petal') {
        pt.x += (pt.vx + Math.sin(this.elapsed * 2 + i) * 18) * dt;
        pt.y += pt.vy * dt;
        pt.rotation += pt.vRot * dt;
        if (pt.y > this.level.worldHeight + 20 || pt.life <= 0) {
          this.particles.splice(i, 1);
        }
      } else {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 280 * dt;
        pt.alpha = Math.max(0, pt.life / pt.maxLife);
        if (pt.life <= 0) {
          this.particles.splice(i, 1);
        }
      }
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 38 * dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  private render(): void {
    if (!this.canvas || !this.ctx) return;

    if (this.canvas.width <= 1 || this.canvas.height <= 1) {
      this.resizeCanvas();
      if (this.canvas.width <= 1 || this.canvas.height <= 1) return;
    }

    const shakeMag = this.shakeTime > 0 ? this.shakeIntensity * (this.shakeTime / 0.28) : 0;
    const shakeX = shakeMag > 0 ? (Math.random() - 0.5) * 2 * shakeMag : 0;
    const shakeY = shakeMag > 0 ? (Math.random() - 0.5) * 2 * shakeMag : 0;

    const isTitleDemo =
      this.gameState === GameState.START ||
      this.gameState === GameState.HOW_TO_PLAY ||
      this.gameState === GameState.LEVEL_SELECT;

    renderGameWorld(this.ctx, this.canvas.width, this.canvas.height, {
      level: this.level,
      player: this.player,
      cameraX: this.cameraX,
      shakeX,
      shakeY,
      lightRatio: isTitleDemo ? 0.92 : Math.max(0, Math.min(1, this.timeLeft / this.level.timeLimit)),
      time: this.elapsed,
      particles: this.particles,
      floatingTexts: this.floatingTexts,
      nearApertureId: this.nearApertureId,
      allCaptured: this.level.apertures.every((a) => a.captured),
      isTitleDemo,
    });
  }
}
