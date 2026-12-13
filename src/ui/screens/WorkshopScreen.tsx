import { h } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { SoundManager } from '../../audio/sfx.ts';
import { COMPONENTS, DEFAULT_RULES, WORKSHOP_TOOLS, isDeckUnitType } from '../../config/rules.ts';
import {
  getOpponentDisplayName,
  translateValidationError,
  translateWorkshopReason,
  useTranslation
} from '../../i18n/index.ts';
import {
  WorkshopRenderer,
  type WorkshopHitTarget,
  type WorkshopSelection
} from '../../renderer/workshopRenderer.ts';
import type { OpponentSource, RaftBuild, ToolType } from '../../engine/types.ts';
import {
  IconDock,
  IconEraser,
  IconHome,
  IconMirror,
  IconRedo,
  IconShare,
  IconSound,
  IconUndo
} from '../components/Icons.tsx';
import { MascotIcon } from '../components/MascotIcon.tsx';
import { WorkshopState } from '../workshopState.ts';

interface WorkshopScreenProps {
  workshop: WorkshopState;
  revision: number;
  opponent: OpponentSource;
  activeRaftName: string;
  muted: boolean;
  sfx: SoundManager;
  onBuildMutated: () => void;
  onToggleMute: () => void;
  onBackMenu: () => void;
  onOpenOpponents: () => void;
  onOpenDock: () => void;
  onOpenShare: () => void;
  onStartBattle: () => void;
}

export function WorkshopScreen({
  workshop,
  revision,
  opponent,
  activeRaftName,
  muted,
  sfx,
  onBuildMutated,
  onToggleMute,
  onBackMenu,
  onOpenOpponents,
  onOpenDock,
  onOpenShare,
  onStartBattle
}: WorkshopScreenProps) {
  const { t, locale } = useTranslation();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<WorkshopRenderer | null>(null);
  const hoveredRef = useRef<WorkshopHitTarget | null>(null);
  const [activeTool, setActiveTool] = useState<ToolType>('swordsman');
  const [selected, setSelected] = useState<WorkshopSelection>(null);
  const [moveMode, setMoveMode] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const validation = useMemo(() => workshop.getValidation(), [workshop, revision]);
  const enemyBuild: RaftBuild = useMemo(
    () => ({
      name: opponent.data.name,
      deck: opponent.data.deck,
      rails: opponent.data.rails,
      ram: opponent.data.ram
    }),
    [opponent]
  );

  const renderStateRef = useRef({
    playerBuild: workshop.build,
    enemyBuild,
    activeTool,
    selected,
    moveMode,
    openProwCount: validation.openProwCount,
    channelLabel: t('workshop.collisionChannel')
  });
  renderStateRef.current = {
    playerBuild: workshop.build,
    enemyBuild,
    activeTool,
    selected,
    moveMode,
    openProwCount: validation.openProwCount,
    channelLabel: t('workshop.collisionChannel')
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new WorkshopRenderer(canvas);
    rendererRef.current = renderer;
    let rafId = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const s = renderStateRef.current;
      renderer.render({
        ...s,
        hovered: hoveredRef.current,
        time: (now - start) / 1000
      });
      rafId = requestAnimationFrame(draw);
    };
    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      rendererRef.current = null;
    };
  }, []);

  const flashNotice = (msg: string) => {
    setNotice(msg);
  };

  const handleCanvasPointerDown = (e: PointerEvent) => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    const hit = renderer.screenToHitTarget(e.clientX, e.clientY, activeTool);
    if (!hit) {
      setSelected(null);
      setMoveMode(false);
      return;
    }

    // 1. Tapping locked rival raft inspects the piece
    if (hit.zone === 'enemy' && hit.kind === 'deck' && hit.col !== undefined && hit.row !== undefined) {
      const enemyPiece = enemyBuild.deck.find((d) => d.col === hit.col && d.row === hit.row);
      setMoveMode(false);
      if (enemyPiece) {
        setSelected({ kind: 'deck', zone: 'enemy', col: hit.col, row: hit.row });
        sfx.playUiClick();
        setNotice(null);
      } else {
        setSelected(null);
      }
      return;
    }

    // 2. Active Move mode on a player deck unit
    if (moveMode && selected?.kind === 'deck' && selected.zone === 'player') {
      if (hit.kind === 'deck' && hit.col !== undefined && hit.row !== undefined) {
        const res = workshop.moveDeckItem(selected.col, selected.row, hit.col, hit.row);
        if (res.ok) {
          sfx.playPlace();
          setSelected({ kind: 'deck', zone: 'player', col: hit.col, row: hit.row });
          setMoveMode(false);
          setNotice(null);
          onBuildMutated();
        } else {
          sfx.playError();
          flashNotice(translateWorkshopReason(res.reason, t('workshop.cannotMove'), t));
        }
        return;
      }
      setMoveMode(false);
    }

    // 3. Prow Ram hit
    if (hit.kind === 'ram' && hit.col !== undefined) {
      if (activeTool === 'erase') {
        const res = workshop.removeRam();
        if (res.ok) {
          sfx.playRemove();
          setSelected(null);
          setNotice(null);
          onBuildMutated();
        }
        return;
      }
      if (activeTool === 'ram') {
        const res = workshop.placeRam(hit.col);
        if (res.ok) {
          sfx.playPlace();
          setSelected(workshop.build.ram ? { kind: 'ram', zone: 'player', col: hit.col } : null);
          setNotice(null);
          onBuildMutated();
        } else {
          sfx.playError();
          flashNotice(translateWorkshopReason(res.reason, t('workshop.cannotMountRam'), t));
        }
        return;
      }
      if (workshop.hasRamAt(hit.col)) {
        setSelected({ kind: 'ram', zone: 'player', col: hit.col });
        sfx.playUiClick();
      }
      return;
    }

    // 4. Side/Rear Rail rim hit
    if (hit.kind === 'rail' && hit.edge && hit.index !== undefined) {
      if (activeTool === 'erase') {
        const res = workshop.removeRail(hit.edge, hit.index);
        if (res.ok) {
          sfx.playRemove();
          setSelected(null);
          setNotice(null);
          onBuildMutated();
        }
        return;
      }
      if (activeTool === 'rail') {
        const res = workshop.placeRail(hit.edge, hit.index);
        if (res.ok) {
          sfx.playPlace();
          setSelected(
            workshop.getRailAt(hit.edge, hit.index)
              ? { kind: 'rail', zone: 'player', edge: hit.edge, index: hit.index }
              : null
          );
          setNotice(null);
          onBuildMutated();
        } else {
          sfx.playError();
          flashNotice(translateWorkshopReason(res.reason, t('workshop.cannotPlaceRail'), t));
        }
        return;
      }
      if (workshop.getRailAt(hit.edge, hit.index)) {
        setSelected({ kind: 'rail', zone: 'player', edge: hit.edge, index: hit.index });
        sfx.playUiClick();
      }
      return;
    }

    // 5. Player Deck tile hit
    if (hit.kind === 'deck' && hit.col !== undefined && hit.row !== undefined) {
      const existing = workshop.getDeckItemAt(hit.col, hit.row);
      if (activeTool === 'erase') {
        const res = workshop.removeDeckItem(hit.col, hit.row);
        if (res.ok) {
          sfx.playRemove();
          setSelected(null);
          setNotice(null);
          onBuildMutated();
        } else {
          sfx.playError();
          flashNotice(translateWorkshopReason(res.reason, t('workshop.cannotRemove'), t));
        }
        return;
      }

      if (activeTool === 'rail') {
        flashNotice(t('workshop.railEdgeHint'));
        sfx.playUiClick();
        return;
      }

      if (activeTool === 'ram') {
        const res = workshop.placeRam(hit.col);
        if (res.ok) {
          sfx.playPlace();
          setSelected(workshop.build.ram ? { kind: 'ram', zone: 'player', col: hit.col } : null);
          setNotice(null);
          onBuildMutated();
        } else {
          sfx.playError();
          flashNotice(translateWorkshopReason(res.reason, t('workshop.cannotMountRam'), t));
        }
        return;
      }

      // Clicking an already-placed identical piece selects it for Move/Remove
      if (existing && existing.type === activeTool) {
        setSelected({ kind: 'deck', zone: 'player', col: hit.col, row: hit.row });
        sfx.playUiClick();
        setNotice(null);
        return;
      }

      if (isDeckUnitType(activeTool)) {
        const res = workshop.placeDeckUnit(activeTool, hit.col, hit.row);
        if (res.ok) {
          sfx.playPlace();
          setSelected({ kind: 'deck', zone: 'player', col: hit.col, row: hit.row });
          setNotice(null);
          onBuildMutated();
        } else {
          sfx.playError();
          flashNotice(translateWorkshopReason(res.reason, t('workshop.cannotPlace'), t));
        }
      }
    }
  };

  // Build selected piece info for inspector ribbon
  const inspected = useMemo(() => {
    if (!selected) return null;
    if (selected.kind === 'ram') {
      if (!workshop.build.ram) return null;
      return {
        locked: false,
        type: 'ram' as const,
        title: `${t('components.ram.name')} (${t('workshop.colLabel', { col: selected.col + 1 })})`,
        hint: t('components.ram.roleTag'),
        canMove: false,
        canRemove: true
      };
    }
    if (selected.kind === 'rail') {
      if (!workshop.getRailAt(selected.edge, selected.index)) return null;
      return {
        locked: false,
        type: 'rail' as const,
        title: `${t('components.rail.name')} (${t(`workshop.railEdges.${selected.edge}`)})`,
        hint: t('components.rail.roleTag'),
        canMove: false,
        canRemove: true
      };
    }
    const piece =
      selected.zone === 'player'
        ? workshop.getDeckItemAt(selected.col, selected.row)
        : enemyBuild.deck.find((d) => d.col === selected.col && d.row === selected.row) ?? null;
    if (!piece) return null;
    const name = t(`components.${piece.type}.name`);
    return {
      locked: selected.zone === 'enemy',
      type: piece.type,
      title: selected.zone === 'enemy' ? t('workshop.rivalPrefix', { name }) : name,
      hint: t(`components.${piece.type}.roleTag`),
      canMove: selected.zone === 'player',
      canRemove: selected.zone === 'player' && piece.type !== 'cabin'
    };
  }, [selected, workshop, revision, enemyBuild, locale]);

  const coachText = useMemo(() => {
    if (notice) return notice;
    if (!validation.valid && validation.errors[0]) {
      return translateValidationError(validation.errors[0], validation.spent, t);
    }
    if (moveMode) return t('workshop.moveHint');
    if (inspected) return t(`components.${inspected.type}.uiHint`);
    if (activeTool === 'erase') return t('workshop.eraseHint');
    return t(`components.${activeTool}.uiHint`);
  }, [notice, validation, moveMode, inspected, activeTool, locale]);

  const handleRemoveSelected = () => {
    if (!selected) return;
    if (selected.kind === 'ram') {
      workshop.removeRam();
    } else if (selected.kind === 'rail') {
      workshop.removeRail(selected.edge, selected.index);
    } else if (selected.zone === 'player') {
      const res = workshop.removeDeckItem(selected.col, selected.row);
      if (!res.ok) {
        sfx.playError();
        flashNotice(translateWorkshopReason(res.reason, t('workshop.cannotRemove'), t));
        return;
      }
    }
    sfx.playRemove();
    setSelected(null);
    setMoveMode(false);
    setNotice(null);
    onBuildMutated();
  };

  return (
    <div className="screen workshop-screen" id="screen-workshop">
      <header className="ws-topbar">
        <button type="button" className="icon-btn" id="ws-btn-menu" aria-label={t('common.mainMenu')} onClick={onBackMenu}>
          <IconHome size={17} />
        </button>

        <button type="button" className="vs-pill" id="ws-btn-opponent" onClick={onOpenOpponents}>
          <span className="vs-label">{t('workshop.vs')}</span>
          <strong className="vs-name">{getOpponentDisplayName(opponent, t)}</strong>
        </button>

        <div className={`gold-pill ${validation.remaining < 0 ? 'over' : ''}`} id="ws-gold">
          <strong>{validation.remaining}g</strong>
          <span className="gold-sub">/{DEFAULT_RULES.budget}</span>
        </div>

        <button
          type="button"
          className="icon-btn"
          id="ws-btn-mute"
          aria-label={muted ? t('common.unmuteSound') : t('common.muteSound')}
          onClick={onToggleMute}
        >
          <IconSound muted={muted} size={17} />
        </button>
      </header>

      <div className="ws-stage">
        <canvas
          ref={canvasRef}
          className="ws-canvas"
          id="workshop-canvas"
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={(e: PointerEvent) => {
            if (e.pointerType === 'touch') return;
            const renderer = rendererRef.current;
            if (!renderer) return;
            hoveredRef.current = renderer.screenToHitTarget(e.clientX, e.clientY, activeTool);
          }}
          onPointerLeave={() => {
            hoveredRef.current = null;
          }}
        />
      </div>

      <div className="ws-panel">
        {inspected ? (
          <div className={`ws-inspector ${inspected.locked ? 'locked' : ''}`} id="ws-inspector">
            <MascotIcon type={inspected.type} size={28} team={inspected.locked ? 1 : 0} />
            <div className="ws-inspector-text">
              <strong>{inspected.title}</strong>
              <span>{inspected.hint}</span>
            </div>
            <div className="ws-inspector-actions">
              {inspected.locked ? (
                <span className="locked-chip">{t('workshop.rivalLocked')}</span>
              ) : (
                <>
                  {inspected.canMove && (
                    <button
                      type="button"
                      className={`btn btn-xs ${moveMode ? 'btn-accent' : 'btn-soft'}`}
                      id="ws-btn-move"
                      onClick={() => {
                        sfx.playUiClick();
                        setMoveMode((m) => !m);
                      }}
                    >
                      {moveMode ? t('workshop.tapTile') : t('workshop.move')}
                    </button>
                  )}
                  {inspected.canRemove && (
                    <button
                      type="button"
                      className="btn btn-xs btn-danger"
                      id="ws-btn-remove-sel"
                      onClick={handleRemoveSelected}
                    >
                      {t('workshop.remove')}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        ) : (
          <div className={`ws-coach ${!validation.valid ? 'warn' : ''}`} id="ws-coach">
            <span className="ws-raft-tag">{activeRaftName}</span>
            <span className="ws-coach-msg">{coachText}</span>
          </div>
        )}

        <div className="ws-dock" id="ws-dock">
          {WORKSHOP_TOOLS.map((tool) => {
            const spec = COMPONENTS[tool];
            const active = activeTool === tool;
            return (
              <button
                key={tool}
                type="button"
                className={`dock-item ${active ? 'active' : ''}`}
                id={`tool-${tool}`}
                onClick={() => {
                  sfx.playUiClick();
                  setActiveTool(tool);
                  setMoveMode(false);
                  setNotice(null);
                }}
              >
                <MascotIcon type={tool} size={26} team={0} />
                <span className="dock-label">{t(`components.${tool}.uiLabel`)}</span>
                <span className="dock-cost">{spec.cost === 0 ? t('common.free') : `${spec.cost}g`}</span>
              </button>
            );
          })}
          <button
            type="button"
            className={`dock-item erase-item ${activeTool === 'erase' ? 'active' : ''}`}
            id="tool-erase"
            onClick={() => {
              sfx.playUiClick();
              setActiveTool('erase');
              setMoveMode(false);
              setNotice(null);
            }}
          >
            <span className="erase-icon-wrap">
              <IconEraser size={19} />
            </span>
            <span className="dock-label">{t('workshop.erase')}</span>
            <span className="dock-cost">{t('workshop.refund')}</span>
          </button>
        </div>

        <div className="ws-footer">
          <div className="ws-footer-tools">
            <button
              type="button"
              className="icon-btn sm"
              id="ws-btn-undo"
              aria-label={t('workshop.undo')}
              disabled={!workshop.canUndo}
              onClick={() => {
                if (workshop.undo()) {
                  sfx.playUiClick();
                  setSelected(null);
                  setMoveMode(false);
                  onBuildMutated();
                }
              }}
            >
              <IconUndo size={15} />
            </button>
            <button
              type="button"
              className="icon-btn sm"
              id="ws-btn-redo"
              aria-label={t('workshop.redo')}
              disabled={!workshop.canRedo}
              onClick={() => {
                if (workshop.redo()) {
                  sfx.playUiClick();
                  setSelected(null);
                  setMoveMode(false);
                  onBuildMutated();
                }
              }}
            >
              <IconRedo size={15} />
            </button>
            <button
              type="button"
              className="icon-btn sm"
              id="ws-btn-mirror"
              aria-label={t('workshop.mirrorRaft')}
              onClick={() => {
                workshop.mirrorHorizontal();
                sfx.playUiClick();
                setSelected(null);
                onBuildMutated();
              }}
            >
              <IconMirror size={15} />
            </button>
            <button
              type="button"
              className="icon-btn sm"
              id="ws-btn-dock"
              aria-label={t('workshop.myRafts')}
              onClick={onOpenDock}
            >
              <IconDock size={15} />
            </button>
            <button
              type="button"
              className="icon-btn sm"
              id="ws-btn-share"
              aria-label={t('workshop.shareRaft')}
              onClick={onOpenShare}
            >
              <IconShare size={15} />
            </button>
          </div>

          <button
            type="button"
            className="btn btn-primary ws-fight-btn"
            id="ws-btn-fight"
            disabled={!validation.valid}
            onClick={onStartBattle}
          >
            {t('workshop.sailAndFight')}
          </button>
        </div>
      </div>
    </div>
  );
}
