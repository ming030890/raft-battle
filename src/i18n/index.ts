import i18next, { type TFunction } from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { useCallback, useEffect, useState } from 'preact/hooks';
import { DEFAULT_RULES } from '../config/rules.ts';
import type {
  ComponentType,
  OpponentSource,
  PresetRaft,
  RaftBuild,
  SimResult,
  ValidationError
} from '../engine/types.ts';
import de from './locales/de.json' with { type: 'json' };
import en from './locales/en.json' with { type: 'json' };
import ja from './locales/ja.json' with { type: 'json' };
import ko from './locales/ko.json' with { type: 'json' };
import zhCN from './locales/zh-CN.json' with { type: 'json' };
import zhTW from './locales/zh-TW.json' with { type: 'json' };

export type Locale = 'en' | 'zh-TW' | 'zh-CN' | 'ja' | 'ko' | 'de';

export interface LocaleOption {
  code: Locale;
  nativeName: string;
  shortLabel: string;
}

export const LOCALE_STORAGE_KEY = 'tiny_raft_battle_locale';

export const LOCALE_OPTIONS: readonly LocaleOption[] = [
  { code: 'en', nativeName: 'English', shortLabel: 'EN' },
  { code: 'zh-TW', nativeName: '繁體中文', shortLabel: '繁中' },
  { code: 'zh-CN', nativeName: '简体中文', shortLabel: '简中' },
  { code: 'ja', nativeName: '日本語', shortLabel: '日本語' },
  { code: 'ko', nativeName: '한국어', shortLabel: '한국어' },
  { code: 'de', nativeName: 'Deutsch', shortLabel: 'DE' }
];

export const RESOURCES = {
  en: { translation: en },
  'zh-TW': { translation: zhTW },
  'zh-CN': { translation: zhCN },
  ja: { translation: ja },
  ko: { translation: ko },
  de: { translation: de }
} as const;

export function isLocale(value: unknown): value is Locale {
  return value === 'en' || value === 'zh-TW' || value === 'zh-CN' || value === 'ja' || value === 'ko' || value === 'de';
}

export function normalizeLocaleTag(rawTag: string): Locale | null {
  const lang = rawTag.trim().toLowerCase().replace(/_/g, '-');
  if (!lang) return null;
  if (lang.startsWith('zh')) {
    if (lang.includes('tw') || lang.includes('hk') || lang.includes('mo') || lang.includes('hant')) {
      return 'zh-TW';
    }
    return 'zh-CN';
  }
  if (lang.startsWith('ja')) return 'ja';
  if (lang.startsWith('ko')) return 'ko';
  if (lang.startsWith('de')) return 'de';
  if (lang.startsWith('en')) return 'en';
  return null;
}

export function resolveLocale(rawLang?: string | readonly string[] | null): Locale {
  if (typeof rawLang === 'string') return normalizeLocaleTag(rawLang) ?? 'en';
  if (Array.isArray(rawLang)) {
    for (const tag of rawLang) {
      const matched = normalizeLocaleTag(tag);
      if (matched) return matched;
    }
    return 'en';
  }
  const current = i18next.resolvedLanguage ?? i18next.language;
  return normalizeLocaleTag(current || '') ?? 'en';
}

if (!i18next.isInitialized) {
  const instance = typeof window !== 'undefined' ? i18next.use(LanguageDetector) : i18next;
  void instance.init({
    resources: RESOURCES,
    supportedLngs: LOCALE_OPTIONS.map((o) => o.code),
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: LOCALE_STORAGE_KEY,
      caches: [],
      convertDetectedLanguage: (lng: string) => normalizeLocaleTag(lng) ?? 'en'
    }
  });
}

export function hasSavedLocale(): boolean {
  try {
    return typeof localStorage !== 'undefined' && isLocale(localStorage.getItem(LOCALE_STORAGE_KEY));
  } catch {
    return false;
  }
}

export function setAppLocale(next: Locale): void {
  const valid: Locale = isLocale(next) ? next : 'en';
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(LOCALE_STORAGE_KEY, valid);
    }
  } catch {
    // Ignore storage errors
  }
  void i18next.changeLanguage(valid);
}

export function syncSystemLocaleIfAuto(): void {
  if (hasSavedLocale() || typeof navigator === 'undefined') return;
  const detected = resolveLocale(navigator.languages?.length ? navigator.languages : [navigator.language]);
  if (detected !== resolveLocale()) {
    void i18next.changeLanguage(detected);
  }
}

export function useTranslation(): {
  t: TFunction;
  locale: Locale;
  setLocale: (next: Locale) => void;
} {
  const [locale, setLocaleState] = useState<Locale>(() => resolveLocale());

  useEffect(() => {
    const onChanged = (lng: string) => {
      setLocaleState(normalizeLocaleTag(lng) ?? 'en');
    };
    i18next.on('languageChanged', onChanged);
    return () => {
      i18next.off('languageChanged', onChanged);
    };
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setAppLocale(next);
  }, []);

  const t = i18next.getFixedT(locale);
  return { t, locale, setLocale };
}

export { i18next };

export function formatRaftSummary(build: Partial<RaftBuild> | null | undefined, t: TFunction): string {
  const counts: Partial<Record<ComponentType, number>> = {};
  for (const it of build?.deck || []) {
    counts[it.type] = (counts[it.type] || 0) + 1;
  }
  if (build?.rails?.length) counts.rail = build.rails.length;
  if (build?.ram) counts.ram = 1;

  const parts: string[] = [];
  for (const type of ['ram', 'cannon', 'bomber', 'knight', 'archer', 'shield', 'swordsman', 'barricade', 'rail'] as const) {
    const n = counts[type];
    if (n) parts.push(`${n}× ${t(`components.${type}.shortName`)}`);
  }
  return parts.join(' · ') || t('common.cabinOnly');
}

export function getOpponentDisplayName(opponent: OpponentSource, t: TFunction): string {
  if (opponent.kind === 'preset') {
    return t(`presets.${opponent.id}.name`, { defaultValue: opponent.data.name });
  }
  return opponent.data.name;
}

export function getPresetCopy(preset: PresetRaft, t: TFunction) {
  return {
    name: t(`presets.${preset.id}.name`, { defaultValue: preset.name }),
    difficulty: t(`presets.${preset.id}.difficulty`, { defaultValue: preset.difficulty }),
    tagline: t(`presets.${preset.id}.tagline`, { defaultValue: preset.tagline })
  };
}

export function translateValidationError(err: ValidationError, spent: number, t: TFunction): string {
  switch (err.code) {
    case 'NO_CABIN':
      return t('validation.noCabin');
    case 'MULTI_CABIN':
      return t('validation.multiCabin');
    case 'NO_BOARDING_ROUTE':
      return t('validation.noBoardingRoute');
    case 'OVER_BUDGET':
      return t('validation.overBudget', { spent, budget: DEFAULT_RULES.budget });
    case 'INVALID_UNIT':
      return t('validation.invalidUnit');
    case 'OUT_OF_BOUNDS':
      return t('validation.outOfBounds');
    case 'OVERLAP':
      return t('validation.overlap');
    case 'INVALID_RAIL':
      return t('validation.invalidRail');
    case 'RAIL_OUT_OF_BOUNDS':
      return t('validation.railOutOfBounds');
    case 'RAIL_OVERLAP':
      return t('validation.railOverlap');
    case 'INVALID_RAM':
      return t('validation.invalidRam');
    default:
      return err.message;
  }
}

export function translateWorkshopReason(reason: string | undefined, fallback: string, t: TFunction): string {
  if (!reason) return fallback;
  if (reason === 'Outside raft deck.') return t('workshop.errors.outsideDeck');
  if (reason.startsWith("Move Captain's Cabin first")) return t('workshop.errors.moveCabinFirst');
  if (reason === 'Nothing to move.') return t('workshop.errors.nothingToMove');
  if (reason === 'Tile is already empty.') return t('workshop.errors.tileEmpty');
  if (reason.startsWith("Captain's Cabin is mandatory")) return t('workshop.errors.cabinMandatory');
  if (reason === 'Invalid rail slot.') return t('workshop.errors.invalidRailSlot');
  if (reason === 'No rail on that edge.') return t('workshop.errors.noRailOnEdge');
  if (reason === 'Invalid prow column.') return t('workshop.errors.invalidProwCol');
  if (reason === 'No Battering Ram mounted.') return t('workshop.errors.noRamMounted');

  const goldMatch = reason.match(/(\d+)g/);
  if (goldMatch) {
    const cost = Number(goldMatch[1]);
    if (reason.includes('Rail')) return t('workshop.errors.notEnoughGoldRail', { cost });
    if (reason.includes('Ram')) return t('workshop.errors.notEnoughGoldRam', { cost });
    return t('workshop.errors.notEnoughGold', { cost });
  }
  return reason;
}

export function translateOutcomeReason(result: SimResult, t: TFunction): string {
  const [hp0, hp1] = result.cabinHp;
  if (hp0 <= 0 && hp1 <= 0) return t('battle.reasons.bothCollapsed');
  if (hp1 <= 0) return t('battle.reasons.enemyDestroyed');
  if (hp0 <= 0) return t('battle.reasons.yourDestroyed');
  if (hp0 > hp1) return t('battle.reasons.timeUpYou', { hp0, hp1 });
  if (hp1 > hp0) return t('battle.reasons.timeUpRival', { hp1, hp0 });
  if (hp0 === hp1) return t('battle.reasons.timeUpTie', { hp: hp0 });
  return t('battle.reasons.completed');
}

export function translateShareError(error: string, t: TFunction): string {
  if (error.includes('Paste a raft code')) return t('share.errors.empty');
  if (error.includes('No Tiny Raft Battle code')) return t('share.errors.noCode');
  if (error.includes('must start with')) return t('share.errors.badPrefix');
  if (error.includes('Invalid or corrupted')) return t('share.errors.corrupted');
  if (error.includes('Unsupported simulation')) return t('share.errors.unsupportedVersion');
  if (error.includes('length mismatch')) return t('share.errors.lengthMismatch');
  if (error.includes('Checksum mismatch')) return t('share.errors.checksumMismatch');
  if (error.includes('Unknown deck unit')) return t('share.errors.unknownUnit');
  if (error.includes('Unknown rail edge')) return t('share.errors.unknownRail');
  return error;
}
