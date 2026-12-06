export enum GameState {
  START = 'START',
  HOW_TO_PLAY = 'HOW_TO_PLAY',
  LEVEL_SELECT = 'LEVEL_SELECT',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  LEVEL_COMPLETED = 'LEVEL_COMPLETED',
  GAME_OVER = 'GAME_OVER',
  FINAL_VICTORY = 'FINAL_VICTORY',
}

export enum BarrierPhase {
  CYAN = 'CYAN',
  AMBER = 'AMBER',
  RED = 'RED',
}

export type LevelId = 1 | 2 | 3 | 4 | 5;
export const TOTAL_LEVELS = 5;

export type PlayerAnimState = 'idle' | 'walk' | 'run' | 'jump' | 'fall' | 'land';

export type SilhouetteType =
  | 'windswept_pine'
  | 'crescent_maple'
  | 'twin_cedar'
  | 'weeping_sakura'
  | 'cascade_juniper'
  | 'spiral_bamboo'
  | 'pagoda_pine';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Platform {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'grass' | 'wood' | 'stone' | 'pergola';
  moving?: {
    axis: 'x' | 'y';
    range: number;
    speed: number;
    phase: number;
    originX: number;
    originY: number;
  };
  vx?: number;
  vy?: number;
}

export interface Checkpoint {
  id: string;
  x: number;
  y: number;
  activated: boolean;
}

export interface ApertureStation {
  id: string;
  x: number;
  y: number;
  label: string;
  silhouette: SilhouetteType;
  targetSize: number; // 20 - 95
  targetAlign: number; // -70 - 70
  captured: boolean;
  perfectCapture: boolean;
}

export interface ColorBarrier {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  cyanDuration: number;
  amberDuration: number;
  redDuration: number;
  phaseOffset: number;
  phase: BarrierPhase;
  phaseProgress: number; // 0..1 within current phase
  colorBlend: { r: number; g: number; b: number };
}

export type BranchKind = 'ground' | 'hanging' | 'thorny' | 'moving';

export interface BranchObstacle {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: BranchKind;
  originX: number;
  originY: number;
  moveAxis?: 'x' | 'y';
  moveRange?: number;
  moveSpeed?: number;
  phase?: number;
}

export interface GardenFlower {
  id: string;
  x: number;
  y: number;
  color: string;
  collected: boolean;
  bobPhase: number;
}

export interface BonsaiProp {
  x: number;
  y: number;
  scale: number;
  variant: 'pine' | 'maple' | 'sakura' | 'stone_lantern' | 'rock';
}

export interface Signpost {
  x: number;
  y: number;
  text: string;
}

export interface LevelSummary {
  id: LevelId;
  name: string;
  subtitle: string;
  description: string;
  timeLimit: number;
  targets: number;
  difficulty: string;
}

export interface LevelDefinition {
  id: LevelId;
  name: string;
  subtitle: string;
  timeLimit: number;
  worldWidth: number;
  worldHeight: number;
  spawn: Vec2;
  exitGate: { x: number; y: number };
  platforms: Platform[];
  checkpoints: Checkpoint[];
  apertures: ApertureStation[];
  barriers: ColorBarrier[];
  branches: BranchObstacle[];
  flowers: GardenFlower[];
  props: BonsaiProp[];
  signposts: Signpost[];
}

export interface PlayerState {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  anim: PlayerAnimState;
  animTime: number;
  landTimer: number;
  squashX: number;
  squashY: number;
  invulnTimer: number;
  blinkTimer: number;
  scarfWave: number;
  safePos: Vec2;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  rotation: number;
  vRot: number;
  kind: 'leaf' | 'petal' | 'dust' | 'sparkle' | 'ring';
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface ApertureModalState {
  active: boolean;
  stationId: string;
  label: string;
  silhouette: SilhouetteType;
  currentSize: number;
  targetSize: number;
  currentAlign: number;
  targetAlign: number;
  focusQuality: number;
  feedbackText: string | null;
  feedbackTone: 'success' | 'warn' | null;
  shutterFlash: number;
  capturedSuccess: boolean;
}

export interface ScoreBreakdown {
  captures: number;
  perfectBonuses: number;
  flowers: number;
  levelClearBonus: number;
  total: number;
}

export interface UISnapshot {
  gameState: GameState;
  levelId: LevelId;
  levelName: string;
  score: number;
  levelScore: ScoreBreakdown;
  timeLeft: number;
  maxTime: number;
  lightRatio: number;
  lives: number;
  maxLives: number;
  capturedCount: number;
  totalTargets: number;
  flowersCollected: number;
  totalFlowers: number;
  muted: boolean;
  nearApertureId: string | null;
  nearApertureLabel: string | null;
  warningBanner: string | null;
  gameOverReason: 'time' | 'lives' | null;
  apertureModal: ApertureModalState | null;
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
  interact: boolean;
  capture: boolean;
}
