import React, { useEffect, useRef } from 'react';
import {
  CAPTURE_THRESHOLD,
  drawIrisViewfinder,
  evaluateApertureFocus,
  PERFECT_THRESHOLD,
} from '../game/aperture';
import { ApertureModalState } from '../game/types';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Camera, X } from 'lucide-react';

interface ApertureOverlayProps {
  modal: ApertureModalState;
  onChangeSize: (value: number) => void;
  onChangeAlign: (value: number) => void;
  onNudge: (dSize: number, dAlign: number) => void;
  onCapture: () => void;
  onClose: () => void;
}

export const ApertureOverlay: React.FC<ApertureOverlayProps> = ({
  modal,
  onChangeSize,
  onChangeAlign,
  onNudge,
  onCapture,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modalRef = useRef(modal);
  modalRef.current = modal;

  useEffect(() => {
    let rafId = 0;
    const renderIris = (now: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          drawIrisViewfinder(ctx, canvas.width, canvas.height, modalRef.current, now / 1000);
        }
      }
      rafId = requestAnimationFrame(renderIris);
    };
    rafId = requestAnimationFrame(renderIris);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const evaluation = evaluateApertureFocus(
    modal.currentSize,
    modal.targetSize,
    modal.currentAlign,
    modal.targetAlign
  );

  // Convert current size (20..95) to a camera-style f-stop display
  const fStop = (16 - ((modal.currentSize - 20) / 75) * 14.2).toFixed(1);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-[#111713]/75"
      role="dialog"
      aria-modal="true"
      aria-label={`Aperture Focus Mechanism — ${modal.label}`}
    >
      <div className="w-full max-w-2xl rounded-2xl bg-[#1d2620] border border-[#d8b062]/40 shadow-2xl overflow-hidden text-[#f5f2e6]">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <div>
            <p className="text-xs text-[#d8b062] font-medium">Canopy-Pruning Iris Array</p>
            <h2 className="text-lg sm:text-xl font-semibold tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>
              Target Silhouette: {modal.label}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex items-center justify-center w-9 h-9 rounded-lg text-[#d6d3c8] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close aperture viewfinder"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main Content Split: Iris Canvas + Precision Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-5 items-center">
          {/* Circular Mechanical Iris Viewfinder Canvas */}
          <div className="relative flex flex-col items-center justify-center">
            <canvas
              ref={canvasRef}
              width={320}
              height={320}
              className="w-[240px] h-[240px] sm:w-[280px] sm:h-[280px] block"
            />

            {/* Capture Feedback Banner */}
            {modal.feedbackText && (
              <div
                className={`mt-2 px-4 py-1.5 rounded-lg text-sm font-bold tracking-wide transition-opacity ${
                  modal.feedbackTone === 'success'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                    : 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                }`}
              >
                {modal.feedbackText}
              </div>
            )}
          </div>

          {/* Numeric Readouts + Keyboard/Touch Controls */}
          <div className="flex flex-col gap-4">
            {/* Focus Quality Percentage Bar */}
            <div>
              <div className="flex items-baseline justify-between mb-1.5">
                <span className="text-xs font-medium text-[#cfc9b8]">Focus Quality</span>
                <span
                  className={`font-mono text-xl font-semibold tabular-nums ${
                    evaluation.isPerfect
                      ? 'text-emerald-300'
                      : evaluation.isCapturable
                        ? 'text-amber-300'
                        : 'text-[#f5f2e6]'
                  }`}
                >
                  {evaluation.focusQuality}%
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-black/40 overflow-hidden border border-white/10">
                <div
                  className={`h-full transition-all duration-100 ${
                    evaluation.isPerfect
                      ? 'bg-emerald-400'
                      : evaluation.isCapturable
                        ? 'bg-amber-400'
                        : 'bg-[#8fb996]'
                  }`}
                  style={{ width: `${evaluation.focusQuality}%` }}
                />
              </div>
              <p className="mt-1.5 text-xs text-[#d6d1c0]">{evaluation.hint}</p>
            </div>

            {/* Aperture Opening Control (UP / DOWN) */}
            <div className="space-y-2 pt-1 border-t border-white/10">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#cfc9b8]">Aperture Size (↑ / ↓)</span>
                <span className="font-mono tabular-nums text-[#f3c46b]">
                  {Math.round(modal.currentSize)} · f/{fStop}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNudge(-4, 0)}
                  className="flex items-center justify-center w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 active:scale-95 transition-transform cursor-pointer shrink-0"
                  aria-label="Decrease aperture opening"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
                <input
                  type="range"
                  min={20}
                  max={95}
                  step={1}
                  value={Math.round(modal.currentSize)}
                  onChange={(e) => onChangeSize(Number(e.target.value))}
                  className="aperture-slider w-full"
                  aria-label="Aperture size slider"
                />
                <button
                  type="button"
                  onClick={() => onNudge(4, 0)}
                  className="flex items-center justify-center w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 active:scale-95 transition-transform cursor-pointer shrink-0"
                  aria-label="Increase aperture opening"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Alignment Control (LEFT / RIGHT) */}
            <div className="space-y-2 pt-1 border-t border-white/10">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#cfc9b8]">Silhouette Alignment (← / →)</span>
                <span className="font-mono tabular-nums text-[#f3c46b]">
                  {Math.round(modal.currentAlign) > 0 ? `+${Math.round(modal.currentAlign)}` : Math.round(modal.currentAlign)}
                  {' · '}
                  {evaluation.alignAccuracy}%
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNudge(0, -5)}
                  className="flex items-center justify-center w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 active:scale-95 transition-transform cursor-pointer shrink-0"
                  aria-label="Align left"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <input
                  type="range"
                  min={-75}
                  max={75}
                  step={1}
                  value={Math.round(modal.currentAlign)}
                  onChange={(e) => onChangeAlign(Number(e.target.value))}
                  className="aperture-slider w-full"
                  aria-label="Alignment slider"
                />
                <button
                  type="button"
                  onClick={() => onNudge(0, 5)}
                  className="flex items-center justify-center w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 active:scale-95 transition-transform cursor-pointer shrink-0"
                  aria-label="Align right"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Capture Action Button */}
            <div className="pt-2 flex flex-col gap-2">
              <button
                type="button"
                onClick={onCapture}
                disabled={modal.capturedSuccess}
                className={`w-full py-3 px-5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                  evaluation.isCapturable
                    ? 'bg-[#e8b954] hover:bg-[#f2ca70] text-[#1c1a14] shadow-lg'
                    : 'bg-white/15 hover:bg-white/25 text-[#f5f2e6]'
                }`}
              >
                <Camera className="w-4 h-4" />
                <span>
                  {modal.capturedSuccess
                    ? 'Silhouette Captured'
                    : evaluation.focusQuality >= PERFECT_THRESHOLD
                      ? 'Capture Perfect Silhouette (E)'
                      : evaluation.focusQuality >= CAPTURE_THRESHOLD
                        ? 'Capture Silhouette (E)'
                        : 'Capture Silhouette (E)'}
                </span>
              </button>
              <p className="text-center text-[11px] text-[#afa998]">
                Target focus ≥ {CAPTURE_THRESHOLD}% · Perfect bonus ≥ {PERFECT_THRESHOLD}% (+50 pts) · Esc to step back
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
