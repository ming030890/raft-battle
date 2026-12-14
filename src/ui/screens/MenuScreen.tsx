import { h } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { PRESETS } from '../../engine/presets.ts';
import { RaftSimulation } from '../../engine/simulation.ts';
import { useTranslation } from '../../i18n/index.ts';
import { RaftBattleRenderer } from '../../renderer/raftRenderer.ts';
import { IconAnchor, IconDock, IconSettings, IconShare, IconSound } from '../components/Icons.tsx';
import { LanguagePicker } from '../components/LanguagePicker.tsx';

interface MenuScreenProps {
  beatenCount: number;
  totalRivals: number;
  savedCount: number;
  muted: boolean;
  onToggleMute: () => void;
  onOpenSettings: () => void;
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
  onOpenSettings,
  onPlayRivals,
  onOpenWorkshop,
  onOpenDock,
  onOpenShare
}: MenuScreenProps) {
  const { t } = useTranslation();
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
          <IconAnchor size={14} /> {t('menu.rivalsCleared', { beaten: beatenCount, total: totalRivals })}
        </span>
        <div className="menu-top-actions">
          <LanguagePicker id="menu-btn-lang" />
          <button
            type="button"
            className="icon-btn"
            id="menu-btn-mute"
            aria-label={muted ? t('common.unmuteSound') : t('common.muteSound')}
            onClick={onToggleMute}
          >
            <IconSound muted={muted} />
          </button>
          <button
            type="button"
            className="icon-btn"
            id="menu-btn-settings"
            aria-label={t('settings.title', { defaultValue: 'Settings' })}
            onClick={onOpenSettings}
          >
            <IconSettings />
          </button>
        </div>
      </div>

      <div className="menu-center">
        <div className="menu-logo-card">
          <div className="menu-kicker">{t('menu.kicker')}</div>
          <h1 className="menu-title">{t('menu.title')}</h1>
          <p className="menu-subtitle">{t('menu.subtitle')}</p>

          <div className="menu-actions">
            <button type="button" className="btn btn-primary btn-lg" id="btn-menu-play" onClick={onPlayRivals}>
              {t('menu.playRivals')}
            </button>
            <button type="button" className="btn btn-accent btn-lg" id="btn-menu-workshop" onClick={onOpenWorkshop}>
              {t('menu.raftWorkshop')}
            </button>
            <div className="menu-action-row">
              <button type="button" className="btn btn-soft" id="btn-menu-dock" onClick={onOpenDock}>
                <IconDock size={16} /> {t('menu.myRafts', { count: savedCount })}
              </button>
              <button type="button" className="btn btn-soft" id="btn-menu-share" onClick={onOpenShare}>
                <IconShare size={16} /> {t('menu.friendDuel')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
