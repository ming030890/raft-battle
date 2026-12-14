import { h } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { SoundManager } from '../../audio/sfx.ts';
import { COMPONENTS, DEFAULT_RULES } from '../../config/rules.ts';
import { RaftSimulation } from '../../engine/simulation.ts';
import { getOpponentDisplayName, translateOutcomeReason, useTranslation } from '../../i18n/index.ts';
import { RaftBattleRenderer } from '../../renderer/raftRenderer.ts';
import type { OpponentSource, RaftBuild, RaftCyclePhase, SimEvent, SimResult } from '../../engine/types.ts';
import { IconPause, IconPlay, IconReplay, IconShare, IconSkip, IconSound } from '../components/Icons.tsx';
import { MascotIcon } from '../components/MascotIcon.tsx';

interface BattleScreenProps {
  battleKey: number;
  previousResult?: SimResult;
  onFinish: (result: SimResult) => void;
  playerBuild: RaftBuild;
  opponent: OpponentSource;
  hasNextStage: boolean;
  muted: boolean;
  sfx: SoundManager;
  onToggleMute: () => void;
  onMarkBeaten: (opponentId: string) => void;
  onReplay: () => void;
  onNextStage: () => void;
  onBackWorkshop: () => void;
  onOpenOpponents: () => void;
  onOpenShare: () => void;
}

interface HudState {
  blueHp: number;
  blueMax: number;
  redHp: number;
  redMax: number;
  time: number;
  phase: RaftCyclePhase;
  collisions: number;
  result: SimResult | null;
}

export function BattleScreen({
  battleKey,
  previousResult,
  onFinish,
  playerBuild,
  opponent,
  hasNextStage,
  muted,
  sfx,
  onToggleMute,
  onMarkBeaten,
  onReplay,
  onNextStage,
  onBackWorkshop,
  onOpenOpponents,
  onOpenShare
}: BattleScreenProps) {
  const { t } = useTranslation();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<RaftSimulation | null>(null);
  const skippedRef = useRef(false);

  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState<0.5 | 1 | 2>(1);
  const pausedRef = useRef(false);
  const speedRef = useRef<0.5 | 1 | 2>(1);
  pausedRef.current = paused;
  speedRef.current = speed;

  // Keep latest callbacks & frozen props in refs so [battleKey] is the ONLY simulation restart dependency!
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;
  const onMarkBeatenRef = useRef(onMarkBeaten);
  onMarkBeatenRef.current = onMarkBeaten;
  const sfxRef = useRef(sfx);
  sfxRef.current = sfx;
  const playerBuildRef = useRef(playerBuild);
  playerBuildRef.current = playerBuild;
  const opponentRef = useRef(opponent);
  opponentRef.current = opponent;
  const splashLabelRef = useRef(t('battle.splash'));
  splashLabelRef.current = t('battle.splash');

  const [hud, setHud] = useState<HudState>({
    blueHp: 300,
    blueMax: 300,
    redHp: 300,
    redMax: 300,
    time: 0,
    phase: 'approach',
    collisions: 0,
    result: null
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const pBuild = playerBuildRef.current;
    const opp = opponentRef.current;
    const enemyBuild: RaftBuild = {
      name: opp.data.name,
      deck: opp.data.deck,
      rails: opp.data.rails,
      ram: opp.data.ram
    };

    const sim = new RaftSimulation(pBuild, enemyBuild);
    simRef.current = sim;
    skippedRef.current = false;
    const renderer = new RaftBattleRenderer(canvas);

    setPaused(false);
    pausedRef.current = false;
    setHud({
      blueHp: 300,
      blueMax: 300,
      redHp: 300,
      redMax: 300,
      time: 0,
      phase: 'approach',
      collisions: 0,
      result: null
    });

    sfxRef.current.playFightStart();

    let finishedHandled = false;
    let finisherTimer = -1; // -1 = not started; >= 0 counts up to 0.72s for 0.35x dramatic Finisher Cam!
    let finisherFocus: { x: number; y: number } | null = null;
    let lastDrumCycle = -1;
    let acc = 0;
    let lastTs = performance.now();
    let lastHudSync = 0;
    let rafId = 0;

    const triggerAudioForEvents = (events: SimEvent[]) => {
      const sound = sfxRef.current;
      let playedCollision = false;
      let playedSplash = false;
      let playedBomb = false;
      let playedCannon = false;
      let playedMelee = false;
      let playedArrow = false;
      let playedVault = false;
      for (const ev of events) {
        if (ev.type === 'raft_collision' && !playedCollision) {
          sound.playRaftCollision(Boolean(ev.ramHit));
          playedCollision = true;
        } else if (ev.type === 'splash' && !playedSplash) {
          sound.playSplash();
          playedSplash = true;
        } else if (ev.type === 'bomb_explode' && !playedBomb) {
          sound.playBomb();
          playedBomb = true;
        } else if (ev.type === 'cannon_fire' && !playedCannon) {
          sound.playCannon();
          playedCannon = true;
        } else if (ev.type === 'rail_break') {
          sound.playRailBreak();
        } else if (ev.type === 'rail_hit') {
          sound.playRailHit();
        } else if (ev.type === 'charge') {
          sound.playCharge();
        } else if (ev.type === 'ninja_vault' && !playedVault) {
          sound.playNinjaVault();
          playedVault = true;
        } else if (ev.type === 'shield_block') {
          sound.playShieldBlock();
        } else if (ev.type === 'melee' && !playedMelee) {
          sound.playMelee();
          playedMelee = true;
        } else if (ev.type === 'arrow_fire' && !playedArrow) {
          sound.playArrow();
          playedArrow = true;
        }
      }
    };

    const finishOnce = () => {
      if (finishedHandled) return;
      finishedHandled = true;
      const res = sim.runToCompletion();
      onFinishRef.current(res);
      const snap = sim.getSnapshot();
      setHud({
        blueHp: Math.max(0, Math.round(snap.cabins[0]?.hp ?? 0)),
        blueMax: snap.cabins[0]?.maxHp ?? 300,
        redHp: Math.max(0, Math.round(snap.cabins[1]?.hp ?? 0)),
        redMax: snap.cabins[1]?.maxHp ?? 300,
        time: snap.time,
        phase: snap.phase,
        collisions: snap.collisionCount,
        result: res
      });
      if (res.winner === 'team0') {
        sfxRef.current.playVictory();
        if (opp.kind === 'preset') {
          onMarkBeatenRef.current(opp.id);
        }
      } else if (res.winner === 'team1') {
        sfxRef.current.playDefeat();
      } else {
        sfxRef.current.playDraw();
      }
    };

    const cycleLen = DEFAULT_RULES.approachDuration + DEFAULT_RULES.contactDuration + DEFAULT_RULES.retreatDuration;

    const loop = (now: number) => {
      const realDt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (!pausedRef.current && sim.status === 'running') {
        acc += realDt * speedRef.current;
        const stepDt = DEFAULT_RULES.dt;
        let steps = 0;
        while (acc >= stepDt && sim.status === 'running' && steps < 6) {
          sim.step();
          if (sim.events.length > 0) {
            renderer.ingestEvents(sim.events, splashLabelRef.current);
            triggerAudioForEvents(sim.events);
          }
          // Soft medieval war-drum roll shortly before collision!
          const curCycle = Math.floor(sim.time / cycleLen);
          const ct = sim.time % cycleLen;
          if (sim.phase === 'approach' && ct >= DEFAULT_RULES.approachDuration - 0.55 && curCycle !== lastDrumCycle) {
            lastDrumCycle = curCycle;
            sfxRef.current.playApproachDrum();
          }
          acc -= stepDt;
          steps++;
        }
      }

      const snap = sim.getSnapshot();
      let finisher: { x: number; y: number; alpha: number } | null = null;
      let renderDt = pausedRef.current ? 0 : realDt;

      if (sim.status !== 'running') {
        if (skippedRef.current) {
          finishOnce();
        } else {
          if (finisherTimer < 0) {
            finisherTimer = 0;
            const lostCabin = snap.winner === 'team0' ? snap.cabins[1] : snap.cabins[0];
            finisherFocus = lostCabin
              ? { x: lostCabin.x, y: lostCabin.y }
              : { x: DEFAULT_RULES.arenaWidth * 0.5, y: DEFAULT_RULES.contactY };
          }
          finisherTimer += realDt;
          renderDt = realDt * 0.35; // 0.35x dramatic Finisher Cam!
          const alpha = Math.min(1, finisherTimer / 0.22) * Math.max(0, 1 - Math.max(0, finisherTimer - 0.55) / 0.25);
          if (finisherFocus && alpha > 0.01) {
            finisher = { x: finisherFocus.x, y: finisherFocus.y, alpha };
          }
          if (finisherTimer >= 0.72) {
            finishOnce();
          }
        }
      } else if (now - lastHudSync > 80) {
        lastHudSync = now;
        setHud({
          blueHp: Math.max(0, Math.round(snap.cabins[0]?.hp ?? 0)),
          blueMax: snap.cabins[0]?.maxHp ?? 300,
          redHp: Math.max(0, Math.round(snap.cabins[1]?.hp ?? 0)),
          redMax: snap.cabins[1]?.maxHp ?? 300,
          time: snap.time,
          phase: snap.phase,
          collisions: snap.collisionCount,
          result: null
        });
      }

      renderer.render(snap, renderDt, finisher);
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      simRef.current = null;
    };
  }, [battleKey]);

  const handleSkip = () => {
    const sim = simRef.current;
    if (!sim || sim.status !== 'running') return;
    sfx.playUiClick();
    skippedRef.current = true;
    // Next animation frame renders the final snapshot and runs finishOnce immediately.
    sim.runToCompletion();
  };

  const cycleSpeed = () => {
    sfx.playUiClick();
    setSpeed((prev) => (prev === 1 ? 2 : prev === 2 ? 0.5 : 1));
  };

  const bluePct = Math.max(0, Math.min(100, (hud.blueHp / hud.blueMax) * 100));
  const redPct = Math.max(0, Math.min(100, (hud.redHp / hud.redMax) * 100));

  return (
    <div className="screen battle-screen" id="screen-battle">
      <canvas ref={canvasRef} className="battle-canvas" id="battle-canvas" />

      {/* Floating top Cabin HP & Cycle Phase HUD */}
      <header className="battle-hud" id="battle-hud">
        <div className="cabin-hp-box blue">
          <div className="cabin-hp-label">
            <span>{t('common.you')}</span>
            <strong id="hud-blue-hp">
              {hud.blueHp}/{hud.blueMax}
            </strong>
          </div>
          <div className="hp-track">
            <div className="hp-fill blue" style={{ width: `${bluePct}%` }} />
          </div>
        </div>

        <div className="battle-clock-box">
          <strong className="battle-clock" id="hud-clock">
            {hud.time.toFixed(1)}s
          </strong>
          <span className={`phase-chip phase-${hud.phase}`} id="hud-phase">
            {t(`battle.phases.${hud.phase}`)}
          </span>
        </div>

        <div className="cabin-hp-box red">
          <div className="cabin-hp-label">
            <span>{getOpponentDisplayName(opponent, t)}</span>
            <strong id="hud-red-hp">
              {hud.redHp}/{hud.redMax}
            </strong>
          </div>
          <div className="hp-track">
            <div className="hp-fill red" style={{ width: `${redPct}%` }} />
          </div>
        </div>

        <button
          type="button"
          className="icon-btn sm"
          id="battle-btn-mute"
          aria-label={muted ? t('common.unmuteSound') : t('common.muteSound')}
          onClick={onToggleMute}
        >
          <IconSound muted={muted} size={16} />
        </button>
      </header>

      {/* Outcome Overlay Banner */}
      {hud.result && (
        <div className="outcome-backdrop" id="battle-outcome">
          <div className={`outcome-card ${hud.result.winner}`}>
            <div className="outcome-kicker">
              {t('battle.outcomeKicker', {
                collisions: hud.result.collisions,
                splashes: hud.result.overboardCount[0] + hud.result.overboardCount[1]
              })}
            </div>
            <h2 className="outcome-title" id="outcome-title">
              {hud.result.winner === 'team0'
                ? t('battle.victory')
                : hud.result.winner === 'team1'
                  ? t('battle.defeat')
                  : t('battle.draw')}
            </h2>
            <p className="outcome-reason">{translateOutcomeReason(hud.result, t)}</p>

            {hud.result.winner === 'team0' &&
              opponent.kind === 'preset' &&
              opponent.data.unlocksComponent && (() => {
                const unlockType = opponent.data.unlocksComponent;
                const spec = COMPONENTS[unlockType];
                return (
                  <div className="unlock-showcase" id="outcome-unlock-banner">
                    <div className="unlock-showcase-kicker">
                      ✨ {t('battle.newCrewUnlocked', { defaultValue: 'NEW UNIT UNLOCKED!' })} ✨
                    </div>
                    <div className="unlock-showcase-body">
                      <div className="unlock-mascot-burst">
                        <MascotIcon type={unlockType} size={58} team={0} />
                      </div>
                      <div className="unlock-showcase-info">
                        <strong className="unlock-showcase-name">
                          {t(`components.${unlockType}.name`, { defaultValue: spec.name })}
                        </strong>
                        <span className="unlock-showcase-role">
                          {t(`components.${unlockType}.roleTag`, { defaultValue: spec.roleTag })}
                        </span>
                        <p className="unlock-showcase-hint">
                          {t(`components.${unlockType}.uiHint`, { defaultValue: spec.uiHint })}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })()}

            <div className="outcome-versus-pills">
              <div className="outcome-crest blue">
                <span className="crest-name">{t('common.you')}</span>
                <div className="crest-bar">
                  <div
                    className="crest-fill blue"
                    style={{ width: `${Math.max(0, Math.min(100, (hud.result.cabinHp[0] / hud.blueMax) * 100))}%` }}
                  />
                </div>
                <strong className="crest-hp">♥ {hud.result.cabinHp[0]}</strong>
              </div>
              <span className="outcome-vs-badge">VS</span>
              <div className="outcome-crest red">
                <span className="crest-name">{getOpponentDisplayName(opponent, t)}</span>
                <div className="crest-bar">
                  <div
                    className="crest-fill red"
                    style={{ width: `${Math.max(0, Math.min(100, (hud.result.cabinHp[1] / hud.redMax) * 100))}%` }}
                  />
                </div>
                <strong className="crest-hp">♥ {hud.result.cabinHp[1]}</strong>
              </div>
            </div>

            <div className="outcome-actions">
              {hud.result.winner === 'team0' && hasNextStage && (
                <button type="button" className="btn btn-primary" id="outcome-btn-next" onClick={onNextStage}>
                  {t('battle.nextRival')}
                </button>
              )}
              <button type="button" className="btn btn-accent" id="outcome-btn-edit" onClick={onBackWorkshop}>
                {t('battle.modifyRaft')}
              </button>
              <div className="outcome-row">
                <button type="button" className="btn btn-soft" id="outcome-btn-replay" onClick={onReplay}>
                  <IconReplay size={15} /> {t('battle.replay')}
                </button>
                <button type="button" className="btn btn-soft" id="outcome-btn-share" onClick={onOpenShare}>
                  <IconShare size={15} /> {t('battle.share')}
                </button>
                <button type="button" className="btn btn-soft" id="outcome-btn-list" onClick={onOpenOpponents}>
                  {t('battle.rivals')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating bottom playback controls */}
      <div className="battle-controls" id="battle-controls">
        <button
          type="button"
          className="ctrl-btn"
          id="battle-btn-pause"
          aria-label={paused ? t('battle.resume') : t('battle.pause')}
          onClick={() => {
            sfx.playUiClick();
            setPaused((p) => !p);
          }}
        >
          {paused ? <IconPlay size={16} /> : <IconPause size={16} />}
        </button>

        <button type="button" className="ctrl-btn speed" id="battle-btn-speed" onClick={cycleSpeed}>
          {speed}×
        </button>

        <button
          type="button"
          className="ctrl-btn"
          id="battle-btn-skip"
          aria-label={t('battle.skipAria')}
          disabled={Boolean(hud.result)}
          onClick={handleSkip}
        >
          <IconSkip size={16} />
          <span>{t('battle.skip')}</span>
        </button>

        <button type="button" className="ctrl-btn" id="battle-btn-replay" onClick={onReplay}>
          <IconReplay size={15} />
          <span>{t('battle.replay')}</span>
        </button>

        <button type="button" className="ctrl-btn primary" id="battle-btn-edit" onClick={onBackWorkshop}>
          {t('battle.edit')}
        </button>
      </div>
    </div>
  );
}
