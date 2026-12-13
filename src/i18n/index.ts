import { createContext } from 'preact';
import { useContext } from 'preact/hooks';
import { DEFAULT_RULES } from '../config/rules.ts';
import type {
  ComponentType,
  OpponentSource,
  PresetRaft,
  RaftBuild,
  SimResult,
  ValidationError
} from '../engine/types.ts';
import { de } from './de.ts';
import { en } from './en.ts';
import { ja } from './ja.ts';
import { ko } from './ko.ts';
import { LOCALE_OPTIONS, type Locale, type TranslationBundle } from './types.ts';
import { zhCN } from './zhCN.ts';
import { zhTW } from './zhTW.ts';

export { LOCALE_OPTIONS };
export type { Locale, TranslationBundle };

export const TRANSLATIONS: Record<Locale, TranslationBundle> = {
  en,
  'zh-TW': zhTW,
  'zh-CN': zhCN,
  ja,
  ko,
  de
};

export function isLocale(value: unknown): value is Locale {
  return value === 'en' || value === 'zh-TW' || value === 'zh-CN' || value === 'ja' || value === 'ko' || value === 'de';
}

function matchSupportedLocale(rawTag: string): Locale | null {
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

export function detectBrowserLocale(rawLang?: string | readonly string[] | null): Locale {
  if (typeof rawLang === 'string') {
    return matchSupportedLocale(rawLang) ?? 'en';
  }
  if (Array.isArray(rawLang)) {
    for (const tag of rawLang) {
      const matched = matchSupportedLocale(tag);
      if (matched) return matched;
    }
    return 'en';
  }

  const candidates: string[] = [];
  if (typeof navigator !== 'undefined') {
    if (Array.isArray(navigator.languages)) {
      candidates.push(...navigator.languages);
    }
    if (typeof navigator.language === 'string') {
      candidates.push(navigator.language);
    }
  }
  try {
    const intlLocale = Intl.DateTimeFormat().resolvedOptions().locale;
    if (intlLocale) candidates.push(intlLocale);
  } catch {
    // Ignore Intl errors in restricted environments
  }

  for (const tag of candidates) {
    const matched = matchSupportedLocale(tag);
    if (matched) return matched;
  }
  return 'en';
}

export function getTranslations(locale: Locale): TranslationBundle {
  return TRANSLATIONS[locale] ?? en;
}

export interface I18nContextValue {
  locale: Locale;
  t: TranslationBundle;
  setLocale: (next: Locale) => void;
}

export const I18nContext = createContext<I18nContextValue>({
  locale: 'en',
  t: en,
  setLocale: () => {}
});

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}

export function formatRaftSummary(build: Partial<RaftBuild> | null | undefined, t: TranslationBundle): string {
  const counts: Partial<Record<ComponentType, number>> = {};
  for (const it of build?.deck || []) {
    counts[it.type] = (counts[it.type] || 0) + 1;
  }
  if (build?.rails?.length) counts.rail = build.rails.length;
  if (build?.ram) counts.ram = 1;

  const parts: string[] = [];
  for (const type of ['ram', 'cannon', 'bomber', 'knight', 'archer', 'shield', 'swordsman', 'barricade', 'rail'] as const) {
    const n = counts[type];
    if (n) parts.push(`${n}× ${t.components[type].shortName}`);
  }
  return parts.join(' · ') || t.common.cabinOnly;
}

export function getOpponentDisplayName(opponent: OpponentSource, t: TranslationBundle): string {
  if (opponent.kind === 'preset') {
    return t.presets[opponent.id]?.name ?? opponent.data.name;
  }
  return opponent.data.name;
}

export function getPresetCopy(preset: PresetRaft, t: TranslationBundle) {
  return (
    t.presets[preset.id] ?? {
      name: preset.name,
      difficulty: preset.difficulty,
      tagline: preset.tagline
    }
  );
}

export function translateValidationError(err: ValidationError, spent: number, t: TranslationBundle): string {
  switch (err.code) {
    case 'NO_CABIN':
      return t.validation.noCabin;
    case 'MULTI_CABIN':
      return t.validation.multiCabin;
    case 'NO_BOARDING_ROUTE':
      return t.validation.noBoardingRoute;
    case 'OVER_BUDGET':
      return t.validation.overBudget(spent, DEFAULT_RULES.budget);
    case 'INVALID_UNIT':
      return t.validation.invalidUnit;
    case 'OUT_OF_BOUNDS':
      return t.validation.outOfBounds;
    case 'OVERLAP':
      return t.validation.overlap;
    case 'INVALID_RAIL':
      return t.validation.invalidRail;
    case 'RAIL_OUT_OF_BOUNDS':
      return t.validation.railOutOfBounds;
    case 'RAIL_OVERLAP':
      return t.validation.railOverlap;
    case 'INVALID_RAM':
      return t.validation.invalidRam;
    default:
      return err.message;
  }
}

export function translateWorkshopReason(reason: string | undefined, fallback: string, t: TranslationBundle): string {
  if (!reason) return fallback;
  if (reason === 'Outside raft deck.') return t.workshop.errors.outsideDeck;
  if (reason.startsWith("Move Captain's Cabin first")) return t.workshop.errors.moveCabinFirst;
  if (reason === 'Nothing to move.') return t.workshop.errors.nothingToMove;
  if (reason === 'Tile is already empty.') return t.workshop.errors.tileEmpty;
  if (reason.startsWith("Captain's Cabin is mandatory")) return t.workshop.errors.cabinMandatory;
  if (reason === 'Invalid rail slot.') return t.workshop.errors.invalidRailSlot;
  if (reason === 'No rail on that edge.') return t.workshop.errors.noRailOnEdge;
  if (reason === 'Invalid prow column.') return t.workshop.errors.invalidProwCol;
  if (reason === 'No Battering Ram mounted.') return t.workshop.errors.noRamMounted;

  const goldMatch = reason.match(/(\d+)g/);
  if (goldMatch) {
    const cost = Number(goldMatch[1]);
    if (reason.includes('Rail')) return t.workshop.errors.notEnoughGoldRail(cost);
    if (reason.includes('Ram')) return t.workshop.errors.notEnoughGoldRam(cost);
    return t.workshop.errors.notEnoughGold(cost);
  }
  return reason;
}

export function translateOutcomeReason(result: SimResult, t: TranslationBundle): string {
  const [hp0, hp1] = result.cabinHp;
  if (hp0 <= 0 && hp1 <= 0) return t.battle.reasons.bothCollapsed;
  if (hp1 <= 0) return t.battle.reasons.enemyDestroyed;
  if (hp0 <= 0) return t.battle.reasons.yourDestroyed;
  if (hp0 > hp1) return t.battle.reasons.timeUpYou(hp0, hp1);
  if (hp1 > hp0) return t.battle.reasons.timeUpRival(hp1, hp0);
  if (hp0 === hp1) return t.battle.reasons.timeUpTie(hp0);
  return t.battle.reasons.completed;
}

export function translateShareError(error: string, t: TranslationBundle): string {
  if (error.includes('Paste a raft code')) return t.share.errors.empty;
  if (error.includes('No Tiny Raft Battle code')) return t.share.errors.noCode;
  if (error.includes('must start with')) return t.share.errors.badPrefix;
  if (error.includes('Invalid or corrupted')) return t.share.errors.corrupted;
  if (error.includes('Unsupported simulation')) return t.share.errors.unsupportedVersion;
  if (error.includes('length mismatch')) return t.share.errors.lengthMismatch;
  if (error.includes('Checksum mismatch')) return t.share.errors.checksumMismatch;
  if (error.includes('Unknown deck unit')) return t.share.errors.unknownUnit;
  if (error.includes('Unknown rail edge')) return t.share.errors.unknownRail;
  return error;
}
