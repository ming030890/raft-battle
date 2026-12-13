import { h } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { LOCALE_OPTIONS, useTranslation, type Locale } from '../../i18n/index.ts';
import { IconGlobe } from './Icons.tsx';

interface LanguagePickerProps {
  id?: string;
  onSelect?: (locale: Locale) => void;
}

export function LanguagePicker({ id = 'btn-lang', onSelect }: LanguagePickerProps) {
  const { locale, t, setLocale } = useTranslation();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  const current = LOCALE_OPTIONS.find((o) => o.code === locale) ?? LOCALE_OPTIONS[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div className="lang-picker" ref={wrapRef}>
      <button
        type="button"
        className="lang-btn"
        id={id}
        aria-label={t('languageLabel')}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
      >
        <IconGlobe size={15} />
        <span>{current.shortLabel}</span>
      </button>

      {open && (
        <div className="lang-menu" id="lang-menu" role="menu">
          {LOCALE_OPTIONS.map((opt) => {
            const active = opt.code === locale;
            return (
              <button
                key={opt.code}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                className={`lang-option ${active ? 'active' : ''}`}
                id={`lang-opt-${opt.code}`}
                onClick={() => {
                  setLocale(opt.code);
                  onSelect?.(opt.code);
                  setOpen(false);
                }}
              >
                <span>{opt.nativeName}</span>
                {active && <span className="lang-check">✓</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
