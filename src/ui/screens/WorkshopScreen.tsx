import { h } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { SoundManager } from '../../audio/sfx.ts';
import { COMPONENTS, DEFAULT_RULES, WORKSHOP_TOOLS, isDeckUnitType } from '../../config/rules.ts';
import { getUnlockStageForComponent } from '../../engine/presets.ts';
import {
  getOpponentDisplayName,
  translateValidationError,
  translateWorkshopReason,
  useTranslation
} from '../../i18n/index.ts';
import {
  WorkshopRenderer,
  type WorkshopDragState,
  type WorkshopHitTarget,
  type WorkshopSelection
} from '../../renderer/workshopRenderer.ts';
import type { ComponentType, DeckUnitType, OpponentSource, RaftBuild, ToolType } from '../../engine/types.ts';
import {
  IconDock,
  IconEraser,
  IconHome,
  IconLock,
  IconMirror,
  IconRedo,
  IconSettings,
  IconShare,
  IconSound,
  IconTrash,
  IconUndo
} from '../components/Icons.tsx';
import { MascotIcon } from '../components/MascotIcon.tsx';
import { WorkshopState } from '../workshopState.ts';

interface WorkshopScreenProps {
  workshop: WorkshopState;
  revision: number;
  opponent: OpponentSource;
  unlockedComponents: Set<ComponentType>;
  activeRaftName: string;
  muted: boolean;
  sfx: SoundManager;
  onBuildMutated: () => void;
  onToggleMute: () => void;
  onOpenSettings: () => void;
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
  unlockedComponents,
  activeRaftName,
  muted,
  sfx,
  onBuildMutated,
  onToggleMute,
  onOpenSettings,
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
  const dragRef = useRef<WorkshopDragState | null>(null);
  const pendingDragRef = useRef<{
    pointerId: number;
    fromCol: number;
    fromRow: number;
    type: DeckUnitType;
    startX: number;
    startY: number;
  } | null>(null);
  const sweepRef = useRef<{
    pointerId: number;
    mode: 'rail-add' | 'rail-remove' | 'erase';
    visited: Set<string>;
    step: number;
  } | null>(null);

  const [activeTool, setActiveTool] = useState<ToolType>('swordsman');
  const [selected, setSelected] = useState<WorkshopSelection>(null);
  const [moveMode, setMoveMode] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // If the active tool becomes locked (e.g. switched from Friend Duel back to Campaign), fall back to swordsman
  useEffect(() => {
    if (activeTool !== 'erase' && !unlockedComponents.has(activeTool)) {
      setActiveTool('swordsman');
    }
  }, [activeTool, unlockedComponents]);

  const validation = useMemo(() => workshop.getValidation(), [workshop, revision]);
  const lockedInBuild = useMemo<ComponentType[]>(() => {
    const locked = new Set<ComponentType>();
    for (const item of workshop.build.deck) {
      if (!unlockedComponents.has(item.type)) locked.add(item.type);
    }
    if (workshop.build.ram && !unlockedComponents.has('ram')) locked.add('ram');
    if (workshop.build.rails.length > 0 && !unlockedComponents.has('rail')) locked.add('rail');
    return [...locked];
  }, [workshop, revision, unlockedComponents]);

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
        drag: dragRef.current,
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

  const applyTapAction = (hit: WorkshopHitTarget) => {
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

  const handleCanvasPointerDown = (e: PointerEvent) => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    const hit = renderer.screenToHitTarget(e.clientX, e.clientY, activeTool);
    if (!hit) {
      setSelected(null);
      setMoveMode(false);
      return;
    }

    // Start sweep-to-paint for Rail or Eraser strokes
    if (activeTool === 'rail' && hit.zone === 'player' && hit.kind === 'rail' && hit.edge && hit.index !== undefined) {
      const hadRail = Boolean(workshop.getRailAt(hit.edge, hit.index));
      const key = `${hit.edge}:${hit.index}`;
      sweepRef.current = {
        pointerId: e.pointerId,
        mode: hadRail ? 'rail-remove' : 'rail-add',
        visited: new Set([key]),
        step: 1
      };
      try {
        (e.currentTarget as HTMLCanvasElement)?.setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore capture errors
      }
      applyTapAction(hit);
      return;
    }

    if (activeTool === 'erase' && hit.zone === 'player') {
      const key =
        hit.kind === 'deck'
          ? `d:${hit.col},${hit.row}`
          : hit.kind === 'rail'
            ? `r:${hit.edge}:${hit.index}`
            : `ram:${hit.col}`;
      sweepRef.current = {
        pointerId: e.pointerId,
        mode: 'erase',
        visited: new Set([key]),
        step: 1
      };
      try {
        (e.currentTarget as HTMLCanvasElement)?.setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore capture errors
      }
      applyTapAction(hit);
      return;
    }

    // Start potential Direct Drag-to-Swap when grabbing an existing player deck unit (outside Move mode)
    if (
      !moveMode &&
      hit.zone === 'player' &&
      hit.kind === 'deck' &&
      hit.col !== undefined &&
      hit.row !== undefined
    ) {
      const existing = workshop.getDeckItemAt(hit.col, hit.row);
      if (existing) {
        pendingDragRef.current = {
          pointerId: e.pointerId,
          fromCol: hit.col,
          fromRow: hit.row,
          type: existing.type,
          startX: e.clientX,
          startY: e.clientY
        };
        try {
          (e.currentTarget as HTMLCanvasElement)?.setPointerCapture?.(e.pointerId);
        } catch {
          // Ignore capture errors
        }
        return;
      }
    }

    applyTapAction(hit);
  };

  const handleCanvasPointerMove = (e: PointerEvent) => {
    const renderer = rendererRef.current;
    if (!renderer) return;

    // 1. Active Sweep-to-Paint stroke (Rail or Eraser)
    const sweep = sweepRef.current;
    if (sweep && sweep.pointerId === e.pointerId) {
      const hit = renderer.screenToHitTarget(e.clientX, e.clientY, activeTool);
      if (!hit || hit.zone !== 'player') return;
      if (sweep.mode === 'rail-add' || sweep.mode === 'rail-remove') {
        if (hit.kind !== 'rail' || !hit.edge || hit.index === undefined) return;
        const key = `${hit.edge}:${hit.index}`;
        if (sweep.visited.has(key)) return;
        sweep.visited.add(key);
        const hasRail = Boolean(workshop.getRailAt(hit.edge, hit.index));
        if (sweep.mode === 'rail-add' && !hasRail) {
          const res = workshop.placeRail(hit.edge, hit.index);
          if (res.ok) {
            sfx.playPlace(sweep.step++);
            setNotice(null);
            onBuildMutated();
          } else {
            sfx.playError();
            flashNotice(translateWorkshopReason(res.reason, t('workshop.cannotPlaceRail'), t));
          }
        } else if (sweep.mode === 'rail-remove' && hasRail) {
          const res = workshop.removeRail(hit.edge, hit.index);
          if (res.ok) {
            sfx.playRemove();
            setNotice(null);
            onBuildMutated();
          }
        }
      } else if (sweep.mode === 'erase') {
        const key =
          hit.kind === 'deck'
            ? `d:${hit.col},${hit.row}`
            : hit.kind === 'rail'
              ? `r:${hit.edge}:${hit.index}`
              : `ram:${hit.col}`;
        if (sweep.visited.has(key)) return;
        sweep.visited.add(key);
        let changed = false;
        if (hit.kind === 'deck' && hit.col !== undefined && hit.row !== undefined) {
          changed = workshop.removeDeckItem(hit.col, hit.row).ok;
        } else if (hit.kind === 'rail' && hit.edge && hit.index !== undefined) {
          changed = workshop.removeRail(hit.edge, hit.index).ok;
        } else if (hit.kind === 'ram') {
          changed = workshop.removeRam().ok;
        }
        if (changed) {
          sfx.playRemove();
          setSelected(null);
          onBuildMutated();
        }
      }
      return;
    }

    // 2. Active or Pending Direct Drag-to-Swap
    const pending = pendingDragRef.current;
    if (pending && pending.pointerId === e.pointerId) {
      const dist = Math.hypot(e.clientX - pending.startX, e.clientY - pending.startY);
      if (!dragRef.current && dist >= 8) {
        dragRef.current = {
          fromCol: pending.fromCol,
          fromRow: pending.fromRow,
          type: pending.type,
          clientX: e.clientX,
          clientY: e.clientY
        };
      }
      if (dragRef.current) {
        const hit = renderer.screenToHitTarget(e.clientX, e.clientY, 'swordsman');
        dragRef.current = {
          ...dragRef.current,
          clientX: e.clientX,
          clientY: e.clientY,
          targetCol: hit?.zone === 'player' && hit.kind === 'deck' ? hit.col : undefined,
          targetRow: hit?.zone === 'player' && hit.kind === 'deck' ? hit.row : undefined
        };
      }
      return;
    }

    // 3. Normal desktop hover preview
    if (e.pointerType === 'touch') return;
    hoveredRef.current = renderer.screenToHitTarget(e.clientX, e.clientY, activeTool);
  };

  const handleCanvasPointerUp = (e: PointerEvent) => {
    if (sweepRef.current && sweepRef.current.pointerId === e.pointerId) {
      sweepRef.current = null;
      return;
    }

    const pending = pendingDragRef.current;
    if (pending && pending.pointerId === e.pointerId) {
      const activeDrag = dragRef.current;
      pendingDragRef.current = null;
      dragRef.current = null;

      if (activeDrag) {
        if (
          activeDrag.targetCol !== undefined &&
          activeDrag.targetRow !== undefined &&
          (activeDrag.targetCol !== activeDrag.fromCol || activeDrag.targetRow !== activeDrag.fromRow)
        ) {
          const res = workshop.moveDeckItem(
            activeDrag.fromCol,
            activeDrag.fromRow,
            activeDrag.targetCol,
            activeDrag.targetRow
          );
          if (res.ok) {
            sfx.playPlace(2);
            setSelected({ kind: 'deck', zone: 'player', col: activeDrag.targetCol, row: activeDrag.targetRow });
            setNotice(null);
            onBuildMutated();
          } else {
            sfx.playError();
          }
        }
        return;
      }

      // Short tap without dragging -> run standard tap action (place/replace/select)
      const renderer = rendererRef.current;
      if (renderer) {
        const hit = renderer.screenToHitTarget(e.clientX, e.clientY, activeTool);
        if (hit) applyTapAction(hit);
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
    if (lockedInBuild.length > 0) {
      const names = lockedInBuild.map((c) => t(`components.${c}.shortName`, { defaultValue: COMPONENTS[c].shortName })).join(', ');
      return t('workshop.lockedInBuild', {
        names,
        defaultValue: `Remove locked items (${names}) or clear earlier stages to unlock them.`
      });
    }
    if (!validation.valid && validation.errors[0]) {
      return translateValidationError(validation.errors[0], validation.spent, t);
    }
    if (moveMode) return t('workshop.moveHint');
    if (inspected) return t(`components.${inspected.type}.uiHint`, { defaultValue: COMPONENTS[inspected.type].uiHint });
    if (activeTool === 'erase') return t('workshop.eraseHint');
    return t(`components.${activeTool}.uiHint`, { defaultValue: COMPONENTS[activeTool].uiHint });
  }, [notice, lockedInBuild, validation, moveMode, inspected, activeTool, locale]);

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

        <button
          type="button"
          className="icon-btn"
          id="ws-btn-settings"
          aria-label={t('settings.title', { defaultValue: 'Settings' })}
          onClick={onOpenSettings}
        >
          <IconSettings size={17} />
        </button>
      </header>

      <div className="ws-stage">
        <canvas
          ref={canvasRef}
          className="ws-canvas"
          id="workshop-canvas"
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={handleCanvasPointerUp}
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
          <div className={`ws-coach ${!validation.valid || lockedInBuild.length > 0 ? 'warn' : ''}`} id="ws-coach">
            <span className="ws-raft-tag">{activeRaftName}</span>
            <span className="ws-coach-msg">{coachText}</span>
          </div>
        )}

        <div className="ws-dock" id="ws-dock">
          {WORKSHOP_TOOLS.map((tool) => {
            const spec = COMPONENTS[tool];
            const active = activeTool === tool;
            const isLocked = !unlockedComponents.has(tool);
            const unlockStage = isLocked ? getUnlockStageForComponent(tool) : null;
            return (
              <button
                key={tool}
                type="button"
                className={`dock-item ${active ? 'active' : ''} ${isLocked ? 'locked' : ''}`}
                id={`tool-${tool}`}
                aria-disabled={isLocked ? 'true' : undefined}
                onClick={() => {
                  if (isLocked) {
                    sfx.playError();
                    const label = t(`components.${tool}.name`, { defaultValue: spec.name });
                    flashNotice(
                      t('workshop.unlockStageHint', {
                        stage: unlockStage ?? 1,
                        name: label,
                        defaultValue: `Clear Stage #${unlockStage ?? 1} to unlock ${label}!`
                      })
                    );
                    return;
                  }
                  sfx.playUiClick();
                  setActiveTool(tool);
                  setMoveMode(false);
                  setNotice(null);
                }}
              >
                {isLocked && (
                  <span className="dock-lock-badge" aria-hidden="true">
                    <IconLock size={10} />
                    {unlockStage ? `#${unlockStage}` : ''}
                  </span>
                )}
                <MascotIcon type={tool} size={26} team={0} />
                <span className="dock-label">{t(`components.${tool}.uiLabel`, { defaultValue: spec.uiLabel })}</span>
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
              id="ws-btn-clear"
              aria-label={t('workshop.clearRaft', { defaultValue: 'Clear raft' })}
              onClick={() => {
                if (workshop.clearBuild()) {
                  sfx.playRemove();
                  setSelected(null);
                  setMoveMode(false);
                  setNotice(null);
                  onBuildMutated();
                }
              }}
            >
              <IconTrash size={15} />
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
            disabled={!validation.valid || lockedInBuild.length > 0}
            onClick={onStartBattle}
          >
            {t('workshop.sailAndFight')}
          </button>
        </div>
      </div>
    </div>
  );
}
