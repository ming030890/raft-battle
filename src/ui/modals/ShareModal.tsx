import { h } from 'preact';
import { useMemo, useState } from 'preact/hooks';
import { QUICK_STARTERS } from '../../config/content.ts';
import {
  buildRaftShareUrl,
  formatRaftChallenge,
  parseRaftShareInput,
  summarizeRaftBuild
} from '../../engine/buildCode.ts';
import type { RaftBuild } from '../../engine/types.ts';
import type { SavedRaft } from '../../storage/garageStore.ts';
import { RaftThumb } from '../components/RaftThumb.tsx';

export type ShareModalMode = 'share' | 'paste' | 'challenger' | 'pick';

export interface IncomingChallenge {
  name: string;
  code: string;
  build: RaftBuild;
}

interface ShareModalProps {
  initialMode: ShareModalMode;
  playerBuild: RaftBuild;
  savedRafts: SavedRaft[];
  incomingChallenge: IncomingChallenge | null;
  onClose: () => void;
  onChallengeFound: (challenge: IncomingChallenge) => void;
  onBattleWithRaft: (playerRaft: RaftBuild, opponent: IncomingChallenge) => void;
  onImportAsOwn: (build: RaftBuild, name: string) => void;
}

export function ShareModal({
  initialMode,
  playerBuild,
  savedRafts,
  incomingChallenge,
  onClose,
  onChallengeFound,
  onBattleWithRaft,
  onImportAsOwn
}: ShareModalProps) {
  const [mode, setMode] = useState<ShareModalMode>(initialMode);
  const [pasteText, setPasteText] = useState('');
  const [pasteError, setPasteError] = useState<string | null>(null);
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<IncomingChallenge | null>(incomingChallenge);

  const playerSummary = useMemo(() => summarizeRaftBuild(playerBuild), [playerBuild]);
  const challengeSummary = useMemo(
    () => (challenge ? summarizeRaftBuild(challenge.build) : null),
    [challenge]
  );

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsg(`${label} copied!`);
    } catch {
      setCopiedMsg(`${label} ready!`);
    }
  };

  const handleCopyChallenge = () => {
    const msg = formatRaftChallenge(playerBuild);
    void copyText(msg, 'Challenge card');
  };

  const handleCopyLink = () => {
    const url = buildRaftShareUrl(window.location.href, playerBuild);
    void copyText(url, 'Duel link');
  };

  const handleParsePaste = () => {
    const parsed = parseRaftShareInput(pasteText);
    if (!parsed.ok) {
      setPasteError(parsed.error);
      return;
    }
    const found: IncomingChallenge = {
      name: parsed.build.name || 'Friend Raft',
      code: parsed.code,
      build: parsed.build
    };
    setPasteError(null);
    setChallenge(found);
    onChallengeFound(found);
    setMode('challenger');
  };

  return (
    <div className="modal-backdrop" id="modal-share" onClick={onClose}>
      <div className="modal-card share-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>
            {mode === 'share'
              ? 'Share Your Raft'
              : mode === 'paste'
                ? 'Enter Friend Code'
                : mode === 'challenger'
                  ? 'Challenger Arrived!'
                  : 'Pick Your Raft'}
          </h3>
          <button type="button" className="icon-btn sm" id="share-btn-close" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </div>

        {mode === 'share' && (
          <div className="share-body" id="share-view-card">
            <div className="postcard">
              <RaftThumb build={playerBuild} width={116} height={96} team={0} />
              <div className="postcard-info">
                <strong>{playerBuild.name || 'My Raft'}</strong>
                <span className="postcard-meta">{playerSummary.spent}g Fleet</span>
                <p className="postcard-crew">{playerSummary.summaryText}</p>
              </div>
            </div>

            {copiedMsg && (
              <div className="toast-inline" id="share-copied-msg">
                {copiedMsg}
              </div>
            )}

            <div className="share-btn-stack">
              <button type="button" className="btn btn-primary" id="share-btn-copy-card" onClick={handleCopyChallenge}>
                Copy Challenge Message
              </button>
              <button type="button" className="btn btn-accent" id="share-btn-copy-link" onClick={handleCopyLink}>
                Copy Direct Duel Link
              </button>
              <button
                type="button"
                className="btn btn-soft"
                id="share-btn-go-paste"
                onClick={() => {
                  setPasteError(null);
                  setMode('paste');
                }}
              >
                Have a Friend&apos;s Code? Paste It →
              </button>
            </div>
          </div>
        )}

        {mode === 'paste' && (
          <div className="share-body" id="share-view-paste">
            <p className="share-hint">Paste a friend&apos;s TR1- raft code or full challenge link below:</p>
            <textarea
              className="text-area"
              id="share-paste-input"
              rows={3}
              placeholder="Paste TR1-... code or duel link"
              value={pasteText}
              onInput={(e) => setPasteText((e.target as HTMLTextAreaElement).value)}
            />
            {pasteError && <div className="error-inline">{pasteError}</div>}
            <div className="share-btn-stack">
              <button type="button" className="btn btn-primary" id="share-btn-load" onClick={handleParsePaste}>
                Inspect Challenger
              </button>
              <button type="button" className="btn btn-soft" onClick={() => setMode('share')}>
                ← Back to My Raft
              </button>
            </div>
          </div>
        )}

        {mode === 'challenger' && challenge && challengeSummary && (
          <div className="share-body" id="share-view-challenger">
            <div className="postcard rival">
              <RaftThumb build={challenge.build} width={116} height={96} team={1} />
              <div className="postcard-info">
                <span className="rival-tag">INCOMING RIVAL</span>
                <strong id="challenger-name">{challenge.name}</strong>
                <span className="postcard-meta">{challengeSummary.spent}g Fleet</span>
                <p className="postcard-crew">{challengeSummary.summaryText}</p>
              </div>
            </div>

            <div className="share-btn-stack">
              <button
                type="button"
                className="btn btn-primary"
                id="challenger-btn-pick"
                onClick={() => setMode('pick')}
              >
                Choose Raft &amp; Battle!
              </button>
              <button
                type="button"
                className="btn btn-soft"
                id="challenger-btn-import"
                onClick={() => {
                  onImportAsOwn(challenge.build, challenge.name);
                  onClose();
                }}
              >
                Save Copy to My Rafts
              </button>
            </div>
          </div>
        )}

        {mode === 'pick' && challenge && (
          <div className="share-body" id="share-view-pick">
            <p className="share-hint">Pick one of your saved rafts or a quick starter to duel {challenge.name}:</p>
            <div className="pick-list">
              {savedRafts.map((raft) => (
                <button
                  key={raft.id}
                  type="button"
                  className="pick-row"
                  onClick={() => {
                    onBattleWithRaft(raft, challenge);
                    onClose();
                  }}
                >
                  <RaftThumb build={raft} width={60} height={52} team={0} />
                  <div className="pick-info">
                    <strong>{raft.name}</strong>
                    <span>{summarizeRaftBuild(raft).summaryText}</span>
                  </div>
                </button>
              ))}
              {QUICK_STARTERS.slice(0, 2).map((st, idx) => (
                <button
                  key={st.label}
                  type="button"
                  className="pick-row starter"
                  id={`pick-starter-${idx}`}
                  onClick={() => {
                    onBattleWithRaft(st.build, challenge);
                    onClose();
                  }}
                >
                  <RaftThumb build={st.build} width={60} height={52} team={0} />
                  <div className="pick-info">
                    <strong>{st.label} (Starter)</strong>
                    <span>{st.sub}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
