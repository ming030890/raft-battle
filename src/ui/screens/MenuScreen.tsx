import { h } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { PRESETS } from '../../engine/presets.ts';
import { RaftSimulation } from '../../engine/simulation.ts';
import { RaftBattleRenderer } from '../../renderer/raftRenderer.ts';
import { IconAnchor, IconDock, IconShare, IconSound } from '../components/Icons.tsx';

interface MenuScreenProps {
  beatenCount: number;
  totalRivals: number;
  savedCount: number;
  muted: boolean;
  onToggleMute: () => void;
  onPlayRivals: () => void;
  onOpenWorkshop: () => void;
  onOpenDock: () => void;
  onOpenShare: () => void;
}

export function MenuScreen({
  beatenCount,
  totalRivals,
  savedCount,
  muted,
  onToggleMute,
  onPlayRivals,
  onOpenWorkshop,
  onOpenDock,
  onOpenShare
}: MenuScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new RaftBattleRenderer(canvas);
    let pairIdx = 0;
    const pairs: Array<[number, number]> = [
      [0, 3],
      [7, 2],
      [4, 5],
      [6, 1]
    ];
    let sim = new RaftSimulation(PRESETS[pairs[0][0]], PRESETS[pairs[0][1]]);
    let resetHold = 0;
    let rafId = 0;
    let lastTs = performance.now();
    let acc = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      if (sim.status === 'running') {
        acc += dt;
        while (acc >= 1 / 60) {
          sim.step();
          acc -= 1 / 60;
        }
      } else {
        resetHold += dt;
        if (resetHold > 1.8) {
          pairIdx = (pairIdx + 1) % pairs.length;
          sim = new RaftSimulation(PRESETS[pairs[pairIdx][0]], PRESETS[pairs[pairIdx][1]]);
          renderer.resetEffects();
          resetHold = 0;
        }
      }
      renderer.render(sim.getSnapshot(), dt);
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="screen menu-screen" id="screen-menu">
      <canvas ref={canvasRef} className="menu-bg-canvas" id="menu-bg-canvas" />
      <div className="menu-scrim" />

      <div className="menu-top-bar">
        <span className="pill-badge">
          <IconAnchor size={14} /> {beatenCount}/{totalRivals} Rivals Cleared
        </span>
        <button
          type="button"
          className="icon-btn"
          id="menu-btn-mute"
          aria-label={muted ? 'Unmute sound' : 'Mute sound'}
          onClick={onToggleMute}
        >
          <IconSound muted={muted} />
        </button>
      </div>

      <div className="menu-center">
        <div className="menu-logo-card">
          <div className="menu-kicker">PHYSICS RAFT AUTO-BATTLER</div>
          <h1 className="menu-title">TINY RAFT BATTLE</h1>
          <p className="menu-subtitle">
            Lash wooden rafts, brace Cannons with Rails, ram rival decks, and knock foes overboard!
          </p>

          <div className="menu-actions">
            <button type="button" className="btn btn-primary btn-lg" id="btn-menu-play" onClick={onPlayRivals}>
              Play Rivals
            </button>
            <button type="button" className="btn btn-accent btn-lg" id="btn-menu-workshop" onClick={onOpenWorkshop}>
              Raft Workshop
            </button>
            <div className="menu-action-row">
              <button type="button" className="btn btn-soft" id="btn-menu-dock" onClick={onOpenDock}>
                <IconDock size={16} /> My Rafts ({savedCount})
              </button>
              <button type="button" className="btn btn-soft" id="btn-menu-share" onClick={onOpenShare}>
                <IconShare size={16} /> Friend Duel
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
