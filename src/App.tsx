import { useEffect, useRef, useState } from 'react';
import { ApertureOverlay } from './components/ApertureOverlay';
import { GameHUD } from './components/GameHUD';
import { GameModals } from './components/GameModals';
import { TouchControls } from './components/TouchControls';
import { BonsaiGameEngine } from './game/engine';
import { GameState, UISnapshot } from './game/types';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<BonsaiGameEngine | null>(null);
  const [snapshot, setSnapshot] = useState<UISnapshot | null>(null);

  useEffect(() => {
    const engine = new BonsaiGameEngine();
    engineRef.current = engine;

    const unsubscribe = engine.subscribe((next) => {
      setSnapshot(next);
    });

    let unmountCanvas: (() => void) | undefined;
    if (canvasRef.current) {
      unmountCanvas = engine.mount(canvasRef.current);
    }

    return () => {
      unsubscribe();
      unmountCanvas?.();
      engineRef.current = null;
    };
  }, []);

  const engine = engineRef.current;

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#1a241d]">
      {/* Isolated full-viewport HTML5 Canvas container so React HUD updates never interrupt 60fps loop */}
      <div className="absolute inset-0 w-full h-full">
        <canvas
          ref={canvasRef}
          className="block w-full h-full"
          aria-label="Bonsai Aperture 2D Platformer Game Viewport"
        />
      </div>

      {/* Active Gameplay HUD & Touch Controls */}
      {snapshot && engine && snapshot.gameState === GameState.PLAYING && (
        <>
          <GameHUD
            snapshot={snapshot}
            onPause={() => engine.togglePause()}
            onRestart={() => engine.restartCurrentLevel()}
            onToggleSound={() => engine.toggleSound()}
            onOpenAperture={(stationId) => engine.openApertureStation(stationId)}
          />

          {!snapshot.apertureModal && (
            <TouchControls
              nearAperture={Boolean(snapshot.nearApertureId)}
              onLeft={(p) => engine.setTouchLeft(p)}
              onRight={(p) => engine.setTouchRight(p)}
              onJump={(p) => engine.setTouchJump(p)}
              onInteract={() => engine.triggerInteract()}
            />
          )}

          {snapshot.apertureModal && snapshot.apertureModal.active && (
            <ApertureOverlay
              modal={snapshot.apertureModal}
              onChangeSize={(v) => engine.setApertureSize(v)}
              onChangeAlign={(v) => engine.setApertureAlign(v)}
              onNudge={(ds, da) => engine.nudgeAperture(ds, da)}
              onCapture={() => engine.attemptApertureCapture()}
              onClose={() => engine.closeApertureModal()}
            />
          )}
        </>
      )}

      {/* Title Screen & Game State Modals */}
      {snapshot && engine && (
        <GameModals
          snapshot={snapshot}
          onPlayLevel={(levelId) => engine.startLevel(levelId, false)}
          onResume={() => engine.togglePause()}
          onRestart={() => engine.restartCurrentLevel()}
          onNextLevel={() => engine.startNextLevel()}
          onOpenHowToPlay={() => engine.openHowToPlay()}
          onCloseHowToPlay={() => engine.closeHowToPlay()}
          onOpenLevelSelect={() => engine.openLevelSelect()}
          onCloseLevelSelect={() => engine.closeLevelSelect()}
          onToggleSound={() => engine.toggleSound()}
          onMainMenu={() => engine.goToStartScreen()}
        />
      )}
    </main>
  );
}
