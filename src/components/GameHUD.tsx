import React from 'react';
import { TOTAL_LEVELS, UISnapshot } from '../game/types';
import {
  AlertTriangle,
  Aperture,
  Heart,
  Pause,
  RotateCcw,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface GameHUDProps {
  snapshot: UISnapshot;
  onPause: () => void;
  onRestart: () => void;
  onToggleSound: () => void;
  onOpenAperture: (stationId: string) => void;
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  snapshot,
  onPause,
  onRestart,
  onToggleSound,
  onOpenAperture,
}) => {
  const lowLight = snapshot.lightRatio < 0.25;
  const lightPercent = Math.round(snapshot.lightRatio * 100);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-col items-center px-3 pt-2.5 sm:px-5 sm:pt-3">
      {/* Compact single-row world-matched HUD bar (no backdrop-filter over active canvas) */}
      <div className="pointer-events-auto w-full max-w-[1380px] rounded-xl bg-[#1a241d]/92 border border-[#d8b062]/30 shadow-lg px-3 py-2 sm:px-4 sm:py-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[#f5f2e6]">
        {/* Left: Game Brand + Level & Silhouette Progress */}
        <div className="flex items-center gap-3 min-w-0">
          <span
            className="text-sm sm:text-base font-bold tracking-tight text-[#f3c46b] whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            BONSAI APERTURE
          </span>
          <span className="hidden md:inline text-white/25" aria-hidden="true">
            ·
          </span>
          <span className="text-xs sm:text-sm font-medium text-[#e4e1d4] whitespace-nowrap truncate">
            Level {snapshot.levelId}/{TOTAL_LEVELS}: {snapshot.levelName}
          </span>
          <span className="hidden sm:inline text-white/25" aria-hidden="true">
            ·
          </span>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-[#b9dec0] whitespace-nowrap shrink-0">
            <Aperture className="w-3.5 h-3.5 text-[#f3c46b]" />
            <span className="tabular-nums">
              {snapshot.capturedCount}/{snapshot.totalTargets} Silhouettes
            </span>
          </span>
        </div>

        {/* Center: Core Meters (Score, Timer, Light Meter, Lives) */}
        <div className="flex items-center gap-3 sm:gap-5 flex-wrap">
          {/* Score */}
          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-[11px] text-[#b8b5a6]">Score</span>
            <span className="font-mono text-sm sm:text-base font-semibold tabular-nums text-[#fde68a]">
              {snapshot.score}
            </span>
          </div>

          {/* Timer */}
          <div
            className={`flex items-baseline gap-1.5 whitespace-nowrap ${
              lowLight ? 'text-amber-300' : 'text-[#f5f2e6]'
            }`}
          >
            <span className="text-[11px] text-[#b8b5a6]">Time</span>
            <span className="font-mono text-sm sm:text-base font-semibold tabular-nums">
              {formatTimer(snapshot.timeLeft)}
            </span>
          </div>

          {/* Light Intensity Meter */}
          <div className="flex items-center gap-2 whitespace-nowrap">
            <Sun
              className={`w-4 h-4 shrink-0 ${
                lowLight ? 'text-amber-400' : 'text-[#f3c46b]'
              }`}
            />
            <div className="w-20 sm:w-28 h-2 rounded-full bg-black/45 border border-white/15 overflow-hidden">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${lightPercent}%`,
                  background: lowLight
                    ? '#f59e0b'
                    : 'linear-gradient(90deg, #e59252 0%, #f3c46b 55%, #fef08a 100%)',
                }}
              />
            </div>
            <span
              className={`font-mono text-xs tabular-nums ${
                lowLight ? 'text-amber-300 font-semibold' : 'text-[#d6d2c2]'
              }`}
            >
              {lightPercent}%
            </span>
          </div>

          {/* Lives */}
          <div className="flex items-center gap-1" aria-label={`Lives: ${snapshot.lives} of ${snapshot.maxLives}`}>
            {Array.from({ length: snapshot.maxLives }).map((_, idx) => {
              const alive = idx < snapshot.lives;
              return (
                <Heart
                  key={idx}
                  className={`w-4 h-4 transition-transform ${
                    alive ? 'fill-[#e05246] text-[#e05246]' : 'text-white/25'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* Right: Utility Action Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleSound}
            className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-white/8 hover:bg-white/16 text-[#e6e3d6] transition-colors cursor-pointer"
            title={snapshot.muted ? 'Turn Sound On' : 'Mute Sound'}
            aria-label={snapshot.muted ? 'Turn Sound On' : 'Mute Sound'}
          >
            {snapshot.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-white/8 hover:bg-white/16 text-[#e6e3d6] transition-colors cursor-pointer"
            title="Restart Level"
            aria-label="Restart Level"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onPause}
            className="flex items-center gap-1.5 px-3 h-8 sm:h-9 rounded-lg bg-white/12 hover:bg-white/20 text-xs font-semibold text-[#f5f2e6] transition-colors cursor-pointer whitespace-nowrap"
            title="Pause Game (Esc)"
          >
            <Pause className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Pause</span>
          </button>
        </div>
      </div>

      {/* Low-Light Urgent Warning */}
      {lowLight && !snapshot.warningBanner && (
        <div className="mt-2 px-3.5 py-1.5 rounded-lg bg-[#3b2114]/92 border border-amber-400/50 text-amber-200 text-xs font-semibold flex items-center gap-2 shadow">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>Light fading fast — capture silhouettes and reach the exit gate!</span>
        </div>
      )}

      {/* Active Hazard / Objective Warning Banner */}
      {snapshot.warningBanner && (
        <div className="mt-2 px-4 py-1.5 rounded-lg bg-[#3e1a18]/95 border border-red-400/55 text-red-100 text-xs sm:text-sm font-semibold flex items-center gap-2 shadow-lg">
          <AlertTriangle className="w-4 h-4 text-red-300 shrink-0" />
          <span>{snapshot.warningBanner}</span>
        </div>
      )}

      {/* Contextual Interactive Aperture Action Prompt when standing beside an uncaptured Aperture Station */}
      {snapshot.nearApertureId && !snapshot.apertureModal && (
        <div className="pointer-events-auto mt-2.5">
          <button
            type="button"
            onClick={() => onOpenAperture(snapshot.nearApertureId!)}
            className="px-4 py-2 rounded-xl bg-[#e8b954] hover:bg-[#f2ca70] text-[#1c1a14] font-semibold text-xs sm:text-sm shadow-lg flex items-center gap-2 transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
          >
            <Aperture className="w-4 h-4" />
            <span>Open Aperture: {snapshot.nearApertureLabel} (↑ or E)</span>
          </button>
        </div>
      )}
    </div>
  );
};
