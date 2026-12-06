import React from 'react';
import { LEVEL_SUMMARIES } from '../game/levels';
import { GameState, LevelId, TOTAL_LEVELS, UISnapshot } from '../game/types';
import {
  Aperture,
  BookOpen,
  Compass,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

interface GameModalsProps {
  snapshot: UISnapshot;
  onPlayLevel: (levelId: LevelId) => void;
  onResume: () => void;
  onRestart: () => void;
  onNextLevel: () => void;
  onOpenHowToPlay: () => void;
  onCloseHowToPlay: () => void;
  onOpenLevelSelect: () => void;
  onCloseLevelSelect: () => void;
  onToggleSound: () => void;
  onMainMenu: () => void;
}

const BonsaiIrisLogo: React.FC = () => (
  <svg
    viewBox="0 0 88 88"
    className="w-16 h-16 sm:w-20 sm:h-20 shrink-0"
    aria-hidden="true"
  >
    <circle cx="44" cy="44" r="40" fill="#1b261f" stroke="#e4bc67" strokeWidth="3" />
    <circle cx="44" cy="44" r="30" fill="#f7eed2" />
    {/* Subtle iris blade ticks around bezel */}
    {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
      <line
        key={deg}
        x1="44"
        y1="8"
        x2="44"
        y2="14"
        stroke="#e4bc67"
        strokeWidth="2"
        transform={`rotate(${deg} 44 44)`}
      />
    ))}
    {/* Miniature bonsai silhouette inside iris */}
    <path d="M31 61 H57 L53 67 H35 Z" fill="#2c3e30" />
    <path
      d="M42 61 C36 48 51 42 48 31"
      fill="none"
      stroke="#243327"
      strokeWidth="4.2"
      strokeLinecap="round"
    />
    <ellipse cx="32" cy="44" rx="10" ry="5" fill="#3a7449" />
    <ellipse cx="56" cy="39" rx="11" ry="5.5" fill="#2f633e" />
    <ellipse cx="46" cy="27" rx="14" ry="6.5" fill="#4b8f56" />
  </svg>
);

export const GameModals: React.FC<GameModalsProps> = ({
  snapshot,
  onPlayLevel,
  onResume,
  onRestart,
  onNextLevel,
  onOpenHowToPlay,
  onCloseHowToPlay,
  onOpenLevelSelect,
  onCloseLevelSelect,
  onToggleSound,
  onMainMenu,
}) => {
  const { gameState } = snapshot;

  // 1. START SCREEN
  if (gameState === GameState.START) {
    return (
      <div className="fixed inset-0 z-30 flex flex-col justify-between p-5 sm:p-10 bg-gradient-to-t from-[#121a14]/82 via-[#121a14]/38 to-[#121a14]/25">
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={onToggleSound}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1a241d]/90 hover:bg-[#233027] border border-[#e4bc67]/35 text-xs sm:text-sm font-medium text-[#f5f2e6] transition-colors cursor-pointer whitespace-nowrap"
          >
            {snapshot.muted ? <VolumeX className="w-4 h-4 text-[#e4bc67]" /> : <Volume2 className="w-4 h-4 text-[#e4bc67]" />}
            <span>{snapshot.muted ? 'Sound Off' : 'Sound On'}</span>
          </button>
        </div>

        {/* Centerpiece Title Lockup + Primary Menu */}
        <div className="mx-auto w-full max-w-xl text-center flex flex-col items-center">
          <BonsaiIrisLogo />

          <h1
            className="mt-4 text-4xl sm:text-6xl font-bold tracking-tight text-[#fffaf0] drop-shadow-[0_4px_18px_rgba(0,0,0,0.5)]"
            style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
          >
            BONSAI APERTURE
          </h1>
          <p className="mt-2 text-base sm:text-lg font-medium text-[#f2dfad] drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]">
            A Miniature Garden Adventure
          </p>

          {/* Primary Action Stack */}
          <div className="mt-7 w-full max-w-xs flex flex-col gap-3">
            <button
              type="button"
              onClick={() => onPlayLevel(1)}
              className="w-full py-3.5 px-6 rounded-xl bg-[#e8b954] hover:bg-[#f2ca70] text-[#1a1812] font-bold text-base shadow-xl flex items-center justify-center gap-2.5 transition-transform active:scale-[0.98] cursor-pointer whitespace-nowrap"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>Play Game</span>
            </button>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onOpenHowToPlay}
                className="py-2.5 px-4 rounded-xl bg-[#1b261f]/92 hover:bg-[#24332a] border border-white/18 text-[#f5f2e6] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4 text-[#e4bc67]" />
                <span>How to Play</span>
              </button>
              <button
                type="button"
                onClick={onOpenLevelSelect}
                className="py-2.5 px-4 rounded-xl bg-[#1b261f]/92 hover:bg-[#24332a] border border-white/18 text-[#f5f2e6] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Compass className="w-4 h-4 text-[#e4bc67]" />
                <span>Level Select</span>
              </button>
            </div>
          </div>
        </div>

        {/* Flat Single Control-Hint Line */}
        <p className="text-center text-xs sm:text-sm text-[#e8e3d5]/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
          ← → Move · Space Jump · ↑ Open Aperture · E Capture Silhouette · Esc Pause
        </p>
      </div>
    );
  }

  // 2. HOW TO PLAY MODAL
  if (gameState === GameState.HOW_TO_PLAY) {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#101612]/80">
        <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#1c261f] border border-[#d8b062]/35 shadow-2xl text-[#f5f2e6]">
          <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
            <h2 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>
              How to Play
            </h2>
            <button
              type="button"
              onClick={onCloseHowToPlay}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[#d6d2c4] hover:bg-white/10 hover:text-white cursor-pointer"
              aria-label="Close instructions"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 space-y-5 text-sm leading-relaxed text-[#e2dfd3]">
            <div>
              <h3 className="text-base font-semibold text-[#f3c46b] mb-1.5">Garden Objective</h3>
              <p>
                Guide the miniature gardener across moss terraces and cedar bridges to operate the
                canopy-pruning aperture arrays, capture sharp bonsai silhouettes before the sunlight
                fades, and reach the Torii Exit Gate.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
              <div>
                <h3 className="text-base font-semibold text-[#f3c46b] mb-2">Movement Controls</h3>
                <ul className="space-y-1.5 text-xs sm:text-sm">
                  <li><strong className="text-white">Left / Right Arrows:</strong> Walk and run</li>
                  <li><strong className="text-white">Space:</strong> Jump across platforms & branches</li>
                  <li><strong className="text-white">Up Arrow:</strong> Open nearby Aperture Station</li>
                  <li><strong className="text-white">Esc:</strong> Pause or close viewfinder</li>
                </ul>
              </div>
              <div>
                <h3 className="text-base font-semibold text-[#f3c46b] mb-2">Iris Aperture Controls</h3>
                <ul className="space-y-1.5 text-xs sm:text-sm">
                  <li><strong className="text-white">Up / Down Arrows:</strong> Widen or narrow blades</li>
                  <li><strong className="text-white">Left / Right Arrows:</strong> Align target silhouette</li>
                  <li><strong className="text-white">E Key / Capture Button:</strong> Capture at ≥ 78% focus</li>
                  <li><strong className="text-white">Perfect Focus (≥ 92%):</strong> +50 bonus points</li>
                </ul>
              </div>
            </div>

            <div className="pt-2 border-t border-white/10">
              <h3 className="text-base font-semibold text-[#f3c46b] mb-2">Colour-Coded Barriers & Hazards</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-cyan-500/12 border border-cyan-400/35">
                  <p className="font-bold text-cyan-300">○ CYAN — SAFE</p>
                  <p className="mt-1 text-[#d9e7e8]">Open mist phase. Cross safely.</p>
                </div>
                <div className="p-3 rounded-xl bg-amber-500/12 border border-amber-400/35">
                  <p className="font-bold text-amber-300">△ AMBER — WAIT</p>
                  <p className="mt-1 text-[#ece3cf]">Shifting warning phase. Pause before entering.</p>
                </div>
                <div className="p-3 rounded-xl bg-red-500/12 border border-red-400/35">
                  <p className="font-bold text-red-300">✕ RED — STOP</p>
                  <p className="mt-1 text-[#efd9d9]">Locked hazard. Costs 1 life and resets to safe lantern.</p>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-[#c7c3b4]">
              <span>Silhouette: +100 · Perfect Bonus: +50 · Flower: +10 · Level Clear: +200</span>
              <button
                type="button"
                onClick={onCloseHowToPlay}
                className="px-5 py-2.5 rounded-xl bg-[#e8b954] hover:bg-[#f2ca70] text-[#1a1812] font-bold text-sm cursor-pointer whitespace-nowrap"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. LEVEL SELECT MODAL
  if (gameState === GameState.LEVEL_SELECT) {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#101612]/80">
        <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-[#1c261f] border border-[#d8b062]/35 shadow-2xl text-[#f5f2e6] overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 shrink-0">
            <div>
              <h2 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>
                Select Garden Level
              </h2>
              <p className="text-xs text-[#c7c3b4] mt-0.5">
                {TOTAL_LEVELS} Miniature Terraces · Choose any garden to play
              </p>
            </div>
            <button
              type="button"
              onClick={onCloseLevelSelect}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[#d6d2c4] hover:bg-white/10 hover:text-white cursor-pointer"
              aria-label="Close level select"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5 sm:p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {LEVEL_SUMMARIES.map((lvl) => (
              <button
                key={lvl.id}
                type="button"
                onClick={() => onPlayLevel(lvl.id)}
                className="text-left p-4 rounded-xl bg-white/6 hover:bg-white/12 border border-[#e4bc67]/28 hover:border-[#e4bc67] transition-all cursor-pointer flex flex-col justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-medium text-[#e4bc67] tabular-nums">
                    Level {lvl.id} · {lvl.timeLimit}s · {lvl.difficulty}
                  </p>
                  <h3 className="mt-1 text-lg font-bold leading-snug" style={{ fontFamily: 'var(--font-display)' }}>
                    {lvl.name}
                  </h3>
                  <p className="text-[11px] font-medium text-[#b9dec0] mt-0.5">{lvl.subtitle}</p>
                  <p className="mt-2 text-xs text-[#d6d2c4] leading-relaxed">{lvl.description}</p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs font-semibold text-[#f3c46b]">
                  <span>
                    {lvl.targets} {lvl.targets === 1 ? 'Silhouette' : 'Silhouettes'}
                  </span>
                  <span>Play →</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 4. PAUSED MODAL
  if (gameState === GameState.PAUSED) {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#101612]/78">
        <div className="w-full max-w-sm rounded-2xl bg-[#1c261f] border border-[#d8b062]/35 shadow-2xl p-6 text-center text-[#f5f2e6]">
          <p className="text-xs font-medium text-[#e4bc67]">Level {snapshot.levelId} · {snapshot.levelName}</p>
          <h2 className="mt-1 text-3xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>
            Game Paused
          </h2>
          <p className="mt-2 text-xs text-[#c7c3b4] tabular-nums">
            Score: {snapshot.score} · Silhouettes: {snapshot.capturedCount}/{snapshot.totalTargets}
          </p>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="w-full py-3 px-5 rounded-xl bg-[#e8b954] hover:bg-[#f2ca70] text-[#1a1812] font-bold text-sm cursor-pointer"
            >
              Resume Game
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="w-full py-2.5 px-5 rounded-xl bg-white/10 hover:bg-white/18 text-sm font-semibold cursor-pointer"
            >
              Restart Level
            </button>
            <button
              type="button"
              onClick={onOpenHowToPlay}
              className="w-full py-2.5 px-5 rounded-xl bg-white/10 hover:bg-white/18 text-sm font-semibold cursor-pointer"
            >
              How to Play
            </button>
            <button
              type="button"
              onClick={onToggleSound}
              className="w-full py-2.5 px-5 rounded-xl bg-white/10 hover:bg-white/18 text-sm font-semibold cursor-pointer"
            >
              {snapshot.muted ? 'Sound: Off (Turn On)' : 'Sound: On (Mute)'}
            </button>
            <button
              type="button"
              onClick={onMainMenu}
              className="w-full py-2.5 px-5 rounded-xl text-[#c7c3b4] hover:text-white hover:bg-white/8 text-sm font-medium cursor-pointer"
            >
              Main Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 5. LEVEL COMPLETED (Levels 1 through 4)
  if (gameState === GameState.LEVEL_COMPLETED) {
    const b = snapshot.levelScore;
    const nextSummary = LEVEL_SUMMARIES.find((l) => l.id === snapshot.levelId + 1);
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#101612]/80">
        <div className="w-full max-w-md rounded-2xl bg-[#1c261f] border border-[#6ee7b7]/45 shadow-2xl p-6 text-center text-[#f5f2e6]">
          <div className="mx-auto w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center">
            <Aperture className="w-6 h-6 text-emerald-300" />
          </div>
          <p className="mt-3 text-xs font-semibold text-emerald-300">
            Level {snapshot.levelId} of {TOTAL_LEVELS} Complete
          </p>
          <h2 className="mt-1 text-3xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>
            {snapshot.levelName} Cleared
          </h2>

          <div className="mt-5 rounded-xl bg-black/25 border border-white/10 p-4 text-sm space-y-2 tabular-nums">
            <div className="flex justify-between">
              <span className="text-[#c7c3b4]">Silhouette Captures</span>
              <span className="font-mono font-semibold text-white">+{b.captures}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#c7c3b4]">Perfect Aperture Bonus</span>
              <span className="font-mono font-semibold text-emerald-300">+{b.perfectBonuses}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#c7c3b4]">Garden Flowers ({snapshot.flowersCollected}/{snapshot.totalFlowers})</span>
              <span className="font-mono font-semibold text-white">+{b.flowers}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#c7c3b4]">Level Completion Bonus</span>
              <span className="font-mono font-semibold text-[#f3c46b]">+{b.levelClearBonus}</span>
            </div>
            <div className="pt-2 border-t border-white/10 flex justify-between text-base font-bold">
              <span>Total Score</span>
              <span className="font-mono text-[#fde68a]">{snapshot.score}</span>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onNextLevel}
              className="w-full py-3.5 px-5 rounded-xl bg-[#e8b954] hover:bg-[#f2ca70] text-[#1a1812] font-bold text-sm cursor-pointer"
            >
              {nextSummary
                ? `Continue to Level ${nextSummary.id}: ${nextSummary.name} →`
                : 'Next Level →'}
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onRestart}
                className="py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/18 text-xs sm:text-sm font-semibold cursor-pointer"
              >
                Replay Level {snapshot.levelId}
              </button>
              <button
                type="button"
                onClick={onMainMenu}
                className="py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/18 text-xs sm:text-sm font-semibold cursor-pointer"
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 6. GAME OVER
  if (gameState === GameState.GAME_OVER) {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#101612]/82">
        <div className="w-full max-w-md rounded-2xl bg-[#1f2120] border border-red-400/35 shadow-2xl p-6 text-center text-[#f5f2e6]">
          <p className="text-xs font-semibold text-red-300">Level {snapshot.levelId} · {snapshot.levelName}</p>
          <h2 className="mt-1 text-3xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>
            Game Over
          </h2>
          <p className="mt-2 text-sm text-[#d6d2c4]">
            {snapshot.gameOverReason === 'time'
              ? 'The garden light faded before all silhouettes could be captured.'
              : 'You ran out of lives navigating the overgrown garden hazards.'}
          </p>

          <div className="mt-5 py-4 px-5 rounded-xl bg-black/30 border border-white/10">
            <p className="text-xs text-[#b8b5a6]">Final Score</p>
            <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-[#fde68a]">
              {snapshot.score}
            </p>
            <p className="mt-1 text-xs text-[#c7c3b4] tabular-nums">
              Silhouettes Captured: {snapshot.capturedCount}/{snapshot.totalTargets}
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onRestart}
              className="w-full py-3.5 px-5 rounded-xl bg-[#e8b954] hover:bg-[#f2ca70] text-[#1a1812] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Restart Level {snapshot.levelId}</span>
            </button>
            <button
              type="button"
              onClick={onMainMenu}
              className="w-full py-2.5 px-5 rounded-xl bg-white/10 hover:bg-white/18 text-sm font-semibold cursor-pointer"
            >
              Main Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 7. FINAL VICTORY (All 5 Levels Completed)
  if (gameState === GameState.FINAL_VICTORY) {
    const b = snapshot.levelScore;
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#101612]/82">
        <div className="w-full max-w-md rounded-2xl bg-[#1c261f] border border-[#e4bc67]/60 shadow-2xl p-6 text-center text-[#f5f2e6]">
          <div className="mx-auto w-14 h-14 rounded-full bg-[#e8b954]/20 border border-[#e8b954]/55 flex items-center justify-center">
            <Trophy className="w-7 h-7 text-[#f3c46b]" />
          </div>
          <p className="mt-3 text-xs font-semibold text-[#f3c46b]">All {TOTAL_LEVELS} Gardens Mastered</p>
          <h2 className="mt-1 text-3xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>
            Final Victory!
          </h2>
          <p className="mt-2 text-sm text-[#dcd8c9]">
            You captured every sharp bonsai silhouette across all five miniature garden terraces
            before the daylight faded.
          </p>

          <div className="mt-5 rounded-xl bg-black/25 border border-white/10 p-4 text-sm space-y-2 tabular-nums">
            <div className="flex justify-between">
              <span className="text-[#c7c3b4]">Level {snapshot.levelId} Silhouettes</span>
              <span className="font-mono font-semibold text-white">+{b.captures}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#c7c3b4]">Perfect Aperture Bonuses</span>
              <span className="font-mono font-semibold text-emerald-300">+{b.perfectBonuses}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#c7c3b4]">Level {snapshot.levelId} Flowers ({snapshot.flowersCollected}/{snapshot.totalFlowers})</span>
              <span className="font-mono font-semibold text-white">+{b.flowers}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#c7c3b4]">Grand Peak Completion Bonus</span>
              <span className="font-mono font-semibold text-[#f3c46b]">+{b.levelClearBonus}</span>
            </div>
            <div className="pt-2 border-t border-white/10 flex justify-between text-base font-bold">
              <span>Grand Total Score</span>
              <span className="font-mono text-[#fde68a]">{snapshot.score}</span>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => onPlayLevel(1)}
              className="w-full py-3.5 px-5 rounded-xl bg-[#e8b954] hover:bg-[#f2ca70] text-[#1a1812] font-bold text-sm cursor-pointer"
            >
              Play Again (Level 1)
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onRestart}
                className="py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/18 text-xs sm:text-sm font-semibold cursor-pointer"
              >
                Replay Level {snapshot.levelId}
              </button>
              <button
                type="button"
                onClick={onMainMenu}
                className="py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/18 text-xs sm:text-sm font-semibold cursor-pointer"
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
