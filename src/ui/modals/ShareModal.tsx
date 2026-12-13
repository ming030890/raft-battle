import { h } from 'preact';
import { useMemo, useState } from 'preact/hooks';
import { QUICK_STARTERS } from '../../config/content.ts';
import {
  buildRaftShareUrl,
  encodeRaftBuild,
  parseRaftShareInput,
  sanitizeRaftName,
  summarizeRaftBuild
} from '../../engine/buildCode.ts';
import type { RaftBuild } from '../../engine/types.ts';
import { formatRaftSummary, translateShareError, useTranslation } from '../../i18n/index.ts';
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
  const { t } = useTranslation();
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
      setCopiedMsg(t('share.copied', { label }));
    } catch {
      setCopiedMsg(t('share.ready', { label }));
    }
  };

  const handleCopyChallenge = () => {
    const name = sanitizeRaftName(playerBuild.name, t('common.myRaft'));
    const code = encodeRaftBuild(playerBuild);
    const msg = t('share.challengeMessage', { name, code });
    void copyText(msg, t('share.challengeCardLabel'));
  };

  const handleCopyLink = () => {
    const url = buildRaftShareUrl(window.location.href, playerBuild);
    void copyText(url, t('share.duelLinkLabel'));
  };

  const handleParsePaste = () => {
    const parsed = parseRaftShareInput(pasteText);
    if (!parsed.ok) {
      setPasteError(translateShareError(parsed.error, t));
      return;
    }
    const found: IncomingChallenge = {
      name: parsed.build.name || t('common.friendRaft'),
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
          <h3>{t(`share.titles.${mode}`)}</h3>
          <button type="button" className="icon-btn sm" id="share-btn-close" aria-label={t('common.close')} onClick={onClose}>
            ✕
          </button>
        </div>

        {mode === 'share' && (
          <div className="share-body" id="share-view-card">
            <div className="postcard">
              <RaftThumb build={playerBuild} width={116} height={96} team={0} />
              <div className="postcard-info">
                <strong>{playerBuild.name || t('common.myRaft')}</strong>
                <span className="postcard-meta">{t('share.fleetCost', { spent: playerSummary.spent })}</span>
                <p className="postcard-crew">{formatRaftSummary(playerBuild, t)}</p>
              </div>
            </div>

            {copiedMsg && (
              <div className="toast-inline" id="share-copied-msg">
                {copiedMsg}
              </div>
            )}

            <div className="share-btn-stack">
              <button type="button" className="btn btn-primary" id="share-btn-copy-card" onClick={handleCopyChallenge}>
                {t('share.copyChallenge')}
              </button>
              <button type="button" className="btn btn-accent" id="share-btn-copy-link" onClick={handleCopyLink}>
                {t('share.copyLink')}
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
                {t('share.haveFriendCode')}
              </button>
            </div>
          </div>
        )}

        {mode === 'paste' && (
          <div className="share-body" id="share-view-paste">
            <p className="share-hint">{t('share.pasteHint')}</p>
            <textarea
              className="text-area"
              id="share-paste-input"
              rows={3}
              placeholder={t('share.pastePlaceholder')}
              value={pasteText}
              onInput={(e) => setPasteText((e.target as HTMLTextAreaElement).value)}
            />
            {pasteError && <div className="error-inline">{pasteError}</div>}
            <div className="share-btn-stack">
              <button type="button" className="btn btn-primary" id="share-btn-load" onClick={handleParsePaste}>
                {t('share.inspectChallenger')}
              </button>
              <button type="button" className="btn btn-soft" onClick={() => setMode('share')}>
                {t('share.backToMyRaft')}
              </button>
            </div>
          </div>
        )}

        {mode === 'challenger' && challenge && challengeSummary && (
          <div className="share-body" id="share-view-challenger">
            <div className="postcard rival">
              <RaftThumb build={challenge.build} width={116} height={96} team={1} />
              <div className="postcard-info">
                <span className="rival-tag">{t('share.incomingRival')}</span>
                <strong id="challenger-name">{challenge.name}</strong>
                <span className="postcard-meta">{t('share.fleetCost', { spent: challengeSummary.spent })}</span>
                <p className="postcard-crew">{formatRaftSummary(challenge.build, t)}</p>
              </div>
            </div>

            <div className="share-btn-stack">
              <button
                type="button"
                className="btn btn-primary"
                id="challenger-btn-pick"
                onClick={() => setMode('pick')}
              >
                {t('share.chooseRaftBattle')}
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
                {t('share.saveCopy')}
              </button>
            </div>
          </div>
        )}

        {mode === 'pick' && challenge && (
          <div className="share-body" id="share-view-pick">
            <p className="share-hint">{t('share.pickHint', { name: challenge.name })}</p>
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
                    <span>{formatRaftSummary(raft, t)}</span>
                  </div>
                </button>
              ))}
              {QUICK_STARTERS.slice(0, 2).map((st, idx) => {
                const label = t(`starters.${st.label}.label`, { defaultValue: st.label });
                const sub = t(`starters.${st.label}.sub`, { defaultValue: st.sub });
                return (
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
                      <strong>{t('share.starterSuffix', { label })}</strong>
                      <span>{sub}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
