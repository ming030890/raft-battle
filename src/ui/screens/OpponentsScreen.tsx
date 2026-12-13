import { h } from 'preact';
import { COMPONENTS, DEFAULT_RULES } from '../../config/rules.ts';
import { PRESETS } from '../../engine/presets.ts';
import type { PresetRaft } from '../../engine/types.ts';
import { validateRaftBuild } from '../../engine/validation.ts';
import { getPresetCopy, useTranslation } from '../../i18n/index.ts';
import { IconHome, IconShare, IconSound } from '../components/Icons.tsx';
import { RaftThumb } from '../components/RaftThumb.tsx';

interface OpponentsScreenProps {
  beatenIds: Set<string>;
  muted: boolean;
  onToggleMute: () => void;
  onBackMenu: () => void;
  onSelectOpponent: (preset: PresetRaft) => void;
  onOpenShare: () => void;
}

export function OpponentsScreen({
  beatenIds,
  muted,
  onToggleMute,
  onBackMenu,
  onSelectOpponent,
  onOpenShare
}: OpponentsScreenProps) {
  const { t } = useTranslation();

  return (
    <div className="screen opponents-screen" id="screen-opponents">
      <header className="top-nav">
        <button type="button" className="icon-btn" id="opp-btn-menu" aria-label={t('common.mainMenu')} onClick={onBackMenu}>
          <IconHome />
        </button>
        <div className="top-nav-title">
          <h2>{t('opponents.title')}</h2>
          <span className="top-nav-sub">{t('opponents.subtitle')}</span>
        </div>
        <button
          type="button"
          className="icon-btn"
          id="opp-btn-mute"
          aria-label={muted ? t('common.unmuteSound') : t('common.muteSound')}
          onClick={onToggleMute}
        >
          <IconSound muted={muted} />
        </button>
      </header>

      <div className="opponents-list" id="opponents-list">
        {PRESETS.map((preset) => {
          const cleared = beatenIds.has(preset.id);
          const copy = getPresetCopy(preset, t);
          const spent = validateRaftBuild(preset, DEFAULT_RULES, { ignoreBudget: true }).spent;
          const unlockSpec = preset.unlocksComponent ? COMPONENTS[preset.unlocksComponent] : null;
          return (
            <button
              key={preset.id}
              type="button"
              className={`opponent-card ${cleared ? 'cleared' : ''}`}
              id={`opp-card-${preset.stage}`}
              onClick={() => onSelectOpponent(preset)}
            >
              <RaftThumb build={preset} width={86} height={74} team={1} />
              <div className="opponent-info">
                <div className="opponent-head">
                  <span className="stage-chip">#{preset.stage}</span>
                  <strong className="opponent-name">{copy.name}</strong>
                  {cleared && <span className="cleared-badge">{t('opponents.cleared')}</span>}
                </div>
                <div className="opponent-meta">
                  <span className="stars" aria-label={t('opponents.starsAria', { stars: preset.stars })}>
                    {'★'.repeat(preset.stars)}
                    {'☆'.repeat(5 - preset.stars)}
                  </span>
                  <span className="diff-tag">{copy.difficulty}</span>
                  {spent > DEFAULT_RULES.budget && <span className="feat-tag boss-gold">{spent}g</span>}
                  {unlockSpec && (
                    <span className={`feat-tag unlock-tag ${cleared ? 'unlocked' : ''}`}>
                      {cleared ? '✓' : '🔓'} {t(`components.${unlockSpec.type}.shortName`, { defaultValue: unlockSpec.shortName })}
                    </span>
                  )}
                  {preset.ram && <span className="feat-tag">{t('opponents.ramTag')}</span>}
                  {preset.rails.length > 0 && (
                    <span className="feat-tag">{t('opponents.railsTag', { count: preset.rails.length })}</span>
                  )}
                </div>
                <p className="opponent-tagline">{copy.tagline}</p>
              </div>
            </button>
          );
        })}

        <button type="button" className="opponent-card friend-card" id="opp-card-friend" onClick={onOpenShare}>
          <div className="friend-icon-box">
            <IconShare size={28} />
          </div>
          <div className="opponent-info">
            <div className="opponent-head">
              <strong className="opponent-name">{t('opponents.friendTitle')}</strong>
            </div>
            <p className="opponent-tagline">{t('opponents.friendTagline')}</p>
          </div>
        </button>
      </div>
    </div>
  );
}
