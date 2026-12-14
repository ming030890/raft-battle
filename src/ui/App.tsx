import { h } from 'preact';
import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { SoundManager } from '../audio/sfx.ts';
import { WORKSHOP_TOOLS } from '../config/rules.ts';
import { encodeRaftBuild, parseRaftShareInput, summarizeRaftBuild } from '../engine/buildCode.ts';
import { DEFAULT_PLAYER_RAFT, PRESETS, getUnlockedComponents, isStageUnlocked } from '../engine/presets.ts';
import type { ComponentType, OpponentSource, PresetRaft, RaftBuild, SimResult } from '../engine/types.ts';
import { i18next, syncSystemLocaleIfAuto, useTranslation } from '../i18n/index.ts';
import { DockStore } from '../storage/garageStore.ts';
import { ProgressStore } from '../storage/progressStore.ts';
import { SettingsStore } from '../storage/settingsStore.ts';
import { DockModal } from './modals/DockModal.tsx';
import { SettingsModal } from './modals/SettingsModal.tsx';
import { ShareModal, type IncomingChallenge, type ShareModalMode } from './modals/ShareModal.tsx';
import { BattleScreen } from './screens/BattleScreen.tsx';
import { MenuScreen } from './screens/MenuScreen.tsx';
import { OpponentsScreen } from './screens/OpponentsScreen.tsx';
import { WorkshopScreen } from './screens/WorkshopScreen.tsx';
import { WorkshopState } from './workshopState.ts';

type ScreenId = 'menu' | 'opponents' | 'workshop' | 'battle';

interface BattleSession {
  key: number;
  previousResult?: SimResult;
  playerBuild: RaftBuild;
  opponent: OpponentSource;
}

function cloneRaft(build: RaftBuild): RaftBuild {
  return {
    name: build.name,
    deck: build.deck.map((d) => ({ ...d })),
    rails: build.rails.map((r) => ({ ...r })),
    ram: build.ram ? { ...build.ram } : null
  };
}

function presetToSource(preset: PresetRaft): OpponentSource {
  return { kind: 'preset', stage: preset.stage, id: preset.id, data: preset };
}

export function App() {
  const dockRef = useRef<DockStore | null>(null);
  const progressRef = useRef<ProgressStore | null>(null);
  const settingsRef = useRef<SettingsStore | null>(null);
  const sfxRef = useRef<SoundManager | null>(null);
  const workshopRef = useRef<WorkshopState | null>(null);

  if (!dockRef.current) dockRef.current = new DockStore({ defaultBuild: DEFAULT_PLAYER_RAFT });
  if (!progressRef.current) progressRef.current = new ProgressStore();
  if (!settingsRef.current) settingsRef.current = new SettingsStore();
  if (!sfxRef.current) sfxRef.current = new SoundManager(settingsRef.current.isMuted());
  if (!workshopRef.current) {
    const active = dockRef.current.getActiveRaft() ?? DEFAULT_PLAYER_RAFT;
    workshopRef.current = new WorkshopState(active);
  }

  const dock = dockRef.current;
  const progress = progressRef.current;
  const settings = settingsRef.current;
  const sfx = sfxRef.current;
  const workshop = workshopRef.current;

  const { t, locale } = useTranslation();
  const [screen, setScreen] = useState<ScreenId>('menu');
  const [muted, setMuted] = useState<boolean>(settings.isMuted());
  const [beatenIds, setBeatenIds] = useState<Set<string>>(() => progress.getBeatenIds());
  const [rafts, setRafts] = useState(() => [...dock.getRafts()]);
  const [activeRaftId, setActiveRaftId] = useState<string | null>(() => dock.getActiveRaft()?.id ?? null);
  const [workshopRev, setWorkshopRev] = useState(0);
  const [opponent, setOpponent] = useState<OpponentSource>(() => presetToSource(PRESETS[0]));
  const [battleSession, setBattleSession] = useState<BattleSession | null>(null);
  const lastDuelRef = useRef<{ opponentId: string; playerCode: string; result: SimResult } | null>(null);
  const battleSeqRef = useRef(1);

  const [dockOpen, setDockOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shareState, setShareState] = useState<{
    open: boolean;
    mode: ShareModalMode;
    challenge: IncomingChallenge | null;
  }>({ open: false, mode: 'share', challenge: null });

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = t('appTitle');
  }, [locale, t]);

  useEffect(() => {
    window.addEventListener('languagechange', syncSystemLocaleIfAuto);
    return () => window.removeEventListener('languagechange', syncSystemLocaleIfAuto);
  }, []);

  const syncDock = useCallback(() => {
    setRafts([...dock.getRafts()]);
    setActiveRaftId(dock.getActiveRaft()?.id ?? null);
  }, [dock]);

  const selectRaft = useCallback(
    (id: string) => {
      const target = dock.selectRaft(id);
      if (target) {
        workshop.loadBuild(target);
        syncDock();
        setWorkshopRev((r) => r + 1);
      }
      return target;
    },
    [dock, workshop, syncDock]
  );

  // Parse incoming deep link #c=TR1-... or #c=TR2-...
  useEffect(() => {
    const hash = window.location.hash || '';
    if (!hash.includes('c=TR1-') && !hash.includes('c=TR2-')) return;
    const parsed = parseRaftShareInput(window.location.href);
    if (parsed.ok) {
      const challenge: IncomingChallenge = {
        name: parsed.build.name || i18next.t('common.friendRaft'),
        code: parsed.code,
        build: parsed.build
      };
      setShareState({ open: true, mode: 'challenger', challenge });
      try {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch {
        // Ignore history restriction
      }
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    const next = settings.setMuted(!muted);
    sfx.setMuted(next);
    setMuted(next);
    if (!next) sfx.playUiClick();
  }, [muted, settings, sfx]);

  const handleBuildMutated = useCallback(() => {
    dock.saveActiveBuild(workshop.build, { markCustom: true });
    syncDock();
    setWorkshopRev((r) => r + 1);
  }, [dock, workshop, syncDock]);

  const handleSelectOpponent = useCallback(
    (preset: PresetRaft) => {
      if (!isStageUnlocked(preset.stage, beatenIds)) {
        sfx.playError();
        return;
      }
      sfx.playUiClick();
      setOpponent(presetToSource(preset));
      setScreen('workshop');
    },
    [sfx, beatenIds]
  );

  const launchBattle = useCallback((pBuild: RaftBuild, opp: OpponentSource) => {
    const nextKey = battleSeqRef.current++;
    const last = lastDuelRef.current;
    const previousResult =
      last && last.opponentId === opp.id && last.playerCode !== encodeRaftBuild(pBuild)
        ? last.result
        : undefined;
    setOpponent(opp);
    setBattleSession({
      key: nextKey,
      previousResult,
      playerBuild: cloneRaft(pBuild),
      opponent: opp
    });
    setScreen('battle');
  }, []);

  const handleStartBattle = useCallback(() => {
    if (!workshop.getValidation().valid) {
      sfx.playError();
      return;
    }
    dock.saveActiveBuild(workshop.build);
    syncDock();
    launchBattle(workshop.build, opponent);
  }, [workshop, dock, syncDock, launchBattle, opponent, sfx]);

  const handleReplay = useCallback(() => {
    if (!battleSession) return;
    sfx.playUiClick();
    setBattleSession((prev) => (prev ? { ...prev, key: battleSeqRef.current++ } : null));
  }, [battleSession, sfx]);

  const handleMarkBeaten = useCallback(
    (id: string) => {
      if (progress.markBeaten(id)) {
        setBeatenIds(progress.getBeatenIds());
      }
    },
    [progress]
  );

  const handleNextStage = useCallback(() => {
    if (opponent.kind !== 'preset') return;
    const next = PRESETS.find((p) => p.stage === opponent.stage + 1);
    if (!next || !isStageUnlocked(next.stage, beatenIds)) return;
    sfx.playUiClick();
    setOpponent(presetToSource(next));
    setScreen('workshop');
  }, [opponent, sfx, beatenIds]);

  const handleResetGame = useCallback(() => {
    progress.reset();
    setBeatenIds(progress.getBeatenIds());
    const starter = dock.reset();
    workshop.loadBuild(starter);
    syncDock();
    setWorkshopRev((r) => r + 1);
    setOpponent(presetToSource(PRESETS[0]));
    setBattleSession(null);
    lastDuelRef.current = null;
    sfx.playRemove();
    setScreen('menu');
  }, [progress, dock, workshop, syncDock, sfx]);

  const handleOpenSettings = useCallback(() => {
    sfx.playUiClick();
    setSettingsOpen(true);
  }, [sfx]);

  const activeRaft = dock.getActiveRaft();
  const hasNextStage = opponent.kind === 'preset' && opponent.stage < PRESETS.length;
  const unlockedComponents = useMemo<Set<ComponentType>>(() => {
    // Friend duels unlock all components so both players always compete on equal footing
    if (opponent.kind === 'code') return new Set<ComponentType>(WORKSHOP_TOOLS);
    return getUnlockedComponents(beatenIds);
  }, [opponent.kind, beatenIds]);

  return (
    <div className="app-shell">
      <main className="phone-frame">
        {screen === 'menu' && (
          <MenuScreen
            beatenCount={beatenIds.size}
            totalRivals={PRESETS.length}
            savedCount={rafts.length}
            muted={muted}
            onToggleMute={handleToggleMute}
            onOpenSettings={handleOpenSettings}
            onPlayRivals={() => {
              sfx.playUiClick();
              setScreen('opponents');
            }}
            onOpenWorkshop={() => {
              sfx.playUiClick();
              setScreen('workshop');
            }}
            onOpenDock={() => {
              sfx.playUiClick();
              setDockOpen(true);
            }}
            onOpenShare={() => {
              sfx.playUiClick();
              setShareState({ open: true, mode: 'share', challenge: null });
            }}
          />
        )}

        {screen === 'opponents' && (
          <OpponentsScreen
            beatenIds={beatenIds}
            muted={muted}
            onToggleMute={handleToggleMute}
            onOpenSettings={handleOpenSettings}
            onBackMenu={() => {
              sfx.playUiClick();
              setScreen('menu');
            }}
            onSelectOpponent={handleSelectOpponent}
            onOpenShare={() => {
              sfx.playUiClick();
              setShareState({ open: true, mode: 'paste', challenge: null });
            }}
          />
        )}

        {screen === 'workshop' && (
          <WorkshopScreen
            workshop={workshop}
            revision={workshopRev}
            opponent={opponent}
            unlockedComponents={unlockedComponents}
            activeRaftName={activeRaft?.name ?? t('common.myRaft')}
            muted={muted}
            sfx={sfx}
            onBuildMutated={handleBuildMutated}
            onToggleMute={handleToggleMute}
            onOpenSettings={handleOpenSettings}
            onBackMenu={() => {
              sfx.playUiClick();
              setScreen('menu');
            }}
            onOpenOpponents={() => {
              sfx.playUiClick();
              setScreen('opponents');
            }}
            onOpenDock={() => {
              sfx.playUiClick();
              setDockOpen(true);
            }}
            onOpenShare={() => {
              sfx.playUiClick();
              setShareState({ open: true, mode: 'share', challenge: null });
            }}
            onStartBattle={handleStartBattle}
          />
        )}

        {screen === 'battle' && battleSession && (
          <BattleScreen
            battleKey={battleSession.key}
            previousResult={battleSession.previousResult}
            onFinish={(result) => {
              lastDuelRef.current = {
                opponentId: battleSession.opponent.id,
                playerCode: encodeRaftBuild(battleSession.playerBuild),
                result
              };
            }}
            playerBuild={battleSession.playerBuild}
            opponent={battleSession.opponent}
            hasNextStage={hasNextStage}
            muted={muted}
            sfx={sfx}
            onToggleMute={handleToggleMute}
            onMarkBeaten={handleMarkBeaten}
            onReplay={handleReplay}
            onNextStage={handleNextStage}
            onBackWorkshop={() => {
              sfx.playUiClick();
              setScreen('workshop');
            }}
            onOpenOpponents={() => {
              sfx.playUiClick();
              setScreen('opponents');
            }}
            onOpenShare={() => {
              sfx.playUiClick();
              setShareState({ open: true, mode: 'share', challenge: null });
            }}
          />
        )}

        {dockOpen && (
          <DockModal
            rafts={rafts}
            activeId={activeRaftId}
            onClose={() => {
              sfx.playUiClick();
              setDockOpen(false);
            }}
            onSelect={(id) => {
              if (selectRaft(id)) sfx.playPlace();
            }}
            onCreateNew={() => {
              const res = dock.createRaft({
                name: t('common.raftNumber', { n: rafts.length + 1 }),
                deck: [{ type: 'cabin', col: 2, row: 3 }],
                rails: [],
                ram: null,
                isCustom: true
              });
              if (res.ok) {
                workshop.loadBuild(res.raft);
                syncDock();
                setWorkshopRev((r) => r + 1);
                sfx.playPlace();
              } else {
                sfx.playError();
              }
            }}
            onRename={(id, name) => {
              const updated = dock.renameRaft(id, name);
              if (updated) {
                if (updated.id === activeRaftId) {
                  workshop.build.name = updated.name;
                }
                syncDock();
                setWorkshopRev((r) => r + 1);
                sfx.playUiClick();
              }
            }}
            onDelete={(id) => {
              const res = dock.deleteRaft(id);
              if (res.deleted) {
                if (res.replacement) workshop.loadBuild(res.replacement);
                syncDock();
                setWorkshopRev((r) => r + 1);
                sfx.playRemove();
              }
            }}
          />
        )}

        {shareState.open && (
          <ShareModal
            initialMode={shareState.mode}
            playerBuild={screen === 'battle' && battleSession ? battleSession.playerBuild : workshop.build}
            savedRafts={rafts}
            incomingChallenge={shareState.challenge}
            onClose={() => {
              sfx.playUiClick();
              setShareState((s) => ({ ...s, open: false }));
            }}
            onChallengeFound={(challenge) => {
              sfx.playPlace();
              setShareState((s) => ({ ...s, challenge }));
            }}
            onBattleWithRaft={(chosenRaft, challenge) => {
              if (chosenRaft.id !== activeRaftId && !selectRaft(chosenRaft.id)) return;
              const oppId = `code-${challenge.code}`;
              const oppSource: OpponentSource = {
                kind: 'code',
                id: oppId,
                data: {
                  id: oppId,
                  name: challenge.name,
                  tagline: summarizeRaftBuild(challenge.build).summaryText,
                  deck: challenge.build.deck,
                  rails: challenge.build.rails,
                  ram: challenge.build.ram
                }
              };
              launchBattle(chosenRaft, oppSource);
            }}
            onImportAsOwn={(build, name) => {
              const res = dock.importRaft(build, { name });
              if (res.ok) {
                workshop.loadBuild(res.raft);
                syncDock();
                setWorkshopRev((r) => r + 1);
                sfx.playPlace();
                setScreen('workshop');
              } else {
                sfx.playError();
              }
            }}
          />
        )}

        {settingsOpen && (
          <SettingsModal
            muted={muted}
            onToggleMute={handleToggleMute}
            onResetGame={handleResetGame}
            onClose={() => {
              sfx.playUiClick();
              setSettingsOpen(false);
            }}
          />
        )}
      </main>
    </div>
  );
}
