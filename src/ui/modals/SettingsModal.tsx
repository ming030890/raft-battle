import { h } from 'preact';
import { useState } from 'preact/hooks';
import { LOCALE_OPTIONS, useTranslation } from '../../i18n/index.ts';
import { IconGlobe, IconSound, IconTrash } from '../components/Icons.tsx';

interface SettingsModalProps {
  muted: boolean;
  onToggleMute: () => void;
  onResetGame: () => void;
  onClose: () => void;
}

export function SettingsModal({ muted, onToggleMute, onResetGame, onClose }: SettingsModalProps) {
  const { locale, t, setLocale } = useTranslation();
  const [confirmingReset, setConfirmingReset] = useState(false);

  return (
    <div
      className="modal-backdrop"
      id="settings-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card settings-modal-card">
        <div className="modal-header">
          <h3>{t('settings.title', { defaultValue: 'Settings' })}</h3>
          <button type="button" className="icon-btn sm" id="settings-btn-close" aria-label={t('common.close')} onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="settings-body">
          {/* 1. Sound Mute Toggle */}
          <div className="settings-section">
            <div className="settings-row">
              <div className="settings-label">
                <IconSound muted={muted} size={17} />
                <span>{t('settings.sound', { defaultValue: 'Sound Effects' })}</span>
              </div>
              <button
                type="button"
                className={`btn btn-sm ${muted ? 'btn-soft' : 'btn-accent'}`}
                id="settings-btn-mute"
                onClick={onToggleMute}
              >
                {muted
                  ? t('settings.muted', { defaultValue: 'Muted' })
                  : t('settings.soundOn', { defaultValue: 'On' })}
              </button>
            </div>
          </div>

          {/* 2. Language Selector */}
          <div className="settings-section">
            <div className="settings-label">
              <IconGlobe size={16} />
              <span>{t('languageLabel', { defaultValue: 'Language' })}</span>
            </div>
            <div className="settings-lang-grid" role="radiogroup" aria-label={t('languageLabel')}>
              {LOCALE_OPTIONS.map((opt) => {
                const active = opt.code === locale;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`settings-lang-btn ${active ? 'active' : ''}`}
                    id={`settings-lang-${opt.code}`}
                    onClick={() => setLocale(opt.code)}
                  >
                    <span>{opt.nativeName}</span>
                    {active && <span className="lang-check">✓</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Reset Game (2-step safe confirmation) */}
          <div className="settings-section danger">
            {!confirmingReset ? (
              <div className="settings-row">
                <div className="settings-label">
                  <IconTrash size={16} />
                  <span>{t('settings.resetGame', { defaultValue: 'Reset Progress' })}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  id="settings-btn-reset"
                  onClick={() => setConfirmingReset(true)}
                >
                  {t('settings.resetBtn', { defaultValue: 'Reset' })}
                </button>
              </div>
            ) : (
              <div className="settings-reset-confirm" id="settings-reset-confirm">
                <p>
                  {t('settings.resetConfirmMsg', {
                    defaultValue: 'Reset all cleared stages, unit unlocks, and saved rafts back to the beginning?'
                  })}
                </p>
                <div className="settings-confirm-actions">
                  <button
                    type="button"
                    className="btn btn-sm btn-soft"
                    id="settings-btn-reset-cancel"
                    onClick={() => setConfirmingReset(false)}
                  >
                    {t('settings.cancel', { defaultValue: 'Cancel' })}
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    id="settings-btn-reset-confirm"
                    onClick={() => {
                      setConfirmingReset(false);
                      onResetGame();
                      onClose();
                    }}
                  >
                    {t('settings.confirmReset', { defaultValue: 'Yes, Reset Game' })}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
