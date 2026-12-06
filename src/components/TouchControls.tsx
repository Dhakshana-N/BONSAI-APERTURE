import React from 'react';
import { Aperture, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';

interface TouchControlsProps {
  nearAperture: boolean;
  onLeft: (pressed: boolean) => void;
  onRight: (pressed: boolean) => void;
  onJump: (pressed: boolean) => void;
  onInteract: () => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  nearAperture,
  onLeft,
  onRight,
  onJump,
  onInteract,
}) => {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-4 pb-4 sm:px-6 sm:pb-5 lg:hidden">
      {/* Left / Right D-pad */}
      <div className="pointer-events-auto flex items-center gap-3">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore if synthetic pointer
            }
            onLeft(true);
          }}
          onPointerUp={() => onLeft(false)}
          onPointerCancel={() => onLeft(false)}
          onLostPointerCapture={() => onLeft(false)}
          className="w-14 h-14 rounded-2xl bg-[#1a241d]/85 active:bg-[#e8b954] active:text-[#1a1812] border border-[#e4bc67]/40 text-[#f5f2e6] flex items-center justify-center shadow-lg touch-none select-none"
          aria-label="Move Left"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore if synthetic pointer
            }
            onRight(true);
          }}
          onPointerUp={() => onRight(false)}
          onPointerCancel={() => onRight(false)}
          onLostPointerCapture={() => onRight(false)}
          className="w-14 h-14 rounded-2xl bg-[#1a241d]/85 active:bg-[#e8b954] active:text-[#1a1812] border border-[#e4bc67]/40 text-[#f5f2e6] flex items-center justify-center shadow-lg touch-none select-none"
          aria-label="Move Right"
        >
          <ArrowRight className="w-6 h-6" />
        </button>
      </div>

      {/* Right Action Buttons: Aperture Interact + Jump */}
      <div className="pointer-events-auto flex items-center gap-3">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onInteract();
          }}
          className={`w-14 h-14 rounded-2xl border flex items-center justify-center shadow-lg touch-none select-none ${
            nearAperture
              ? 'bg-[#e8b954] text-[#1a1812] border-[#fff2cc]'
              : 'bg-[#1a241d]/85 text-[#e4bc67] border-[#e4bc67]/40'
          }`}
          aria-label="Interact with Aperture"
        >
          <Aperture className="w-6 h-6" />
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore if synthetic pointer
            }
            onJump(true);
          }}
          onPointerUp={() => onJump(false)}
          onPointerCancel={() => onJump(false)}
          onLostPointerCapture={() => onJump(false)}
          className="w-16 h-16 rounded-2xl bg-[#2a5c3f]/90 active:bg-[#499464] border border-[#a7f3d0]/45 text-white font-bold flex flex-col items-center justify-center shadow-lg touch-none select-none"
          aria-label="Jump"
        >
          <ArrowUp className="w-6 h-6" />
          <span className="text-[10px] leading-none mt-0.5">Jump</span>
        </button>
      </div>
    </div>
  );
};
