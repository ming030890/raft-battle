import { h } from 'preact';
import { PRESETS } from '../../engine/presets.ts';
import type { PresetRaft } from '../../engine/types.ts';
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
  return (
    <div className="screen opponents-screen" id="screen-opponents">
      <header className="top-nav">
        <button type="button" className="icon-btn" id="opp-btn-menu" aria-label="Main Menu" onClick={onBackMenu}>
          <IconHome />
        </button>
        <div className="top-nav-title">
          <h2>Rival Rafts</h2>
          <span className="top-nav-sub">Inspect a rival, build your counter-raft &amp; set sail!</span>
        </div>
        <button
          type="button"
          className="icon-btn"
          id="opp-btn-mute"
          aria-label={muted ? 'Unmute sound' : 'Mute sound'}
          onClick={onToggleMute}
        >
          <IconSound muted={muted} />
        </button>
      </header>

      <div className="opponents-list" id="opponents-list">
        {PRESETS.map((preset) => {
          const cleared = beatenIds.has(preset.id);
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
                  <strong className="opponent-name">{preset.name}</strong>
                  {cleared && <span className="cleared-badge">CLEARED</span>}
                </div>
                <div className="opponent-meta">
                  <span className="stars" aria-label={`${preset.stars} stars`}>
                    {'★'.repeat(preset.stars)}
                    {'☆'.repeat(5 - preset.stars)}
                  </span>
                  <span className="diff-tag">{preset.difficulty}</span>
                  {preset.ram && <span className="feat-tag">RAM</span>}
                  {preset.rails.length > 0 && <span className="feat-tag">{preset.rails.length} RAILS</span>}
                </div>
                <p className="opponent-tagline">{preset.tagline}</p>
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
              <strong className="opponent-name">Challenge a Friend&apos;s Raft</strong>
            </div>
            <p className="opponent-tagline">Paste a TR1- raft code or share link to duel any player&apos;s creation!</p>
          </div>
        </button>
      </div>
    </div>
  );
}
