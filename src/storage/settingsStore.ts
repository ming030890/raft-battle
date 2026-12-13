import { detectBrowserLocale, isLocale, type Locale } from '../i18n/index.ts';
import { createBrowserStorage, type KeyValueStorage } from './kvStorage.ts';

export const SETTINGS_STORAGE_KEY = 'tiny_raft_battle_settings_v1';

interface StoredSettings {
  muted?: unknown;
  locale?: unknown;
}

export class SettingsStore {
  private storage: KeyValueStorage | null;
  private muted: boolean;
  private explicitLocale: Locale | null;

  constructor({ storage = createBrowserStorage() }: { storage?: KeyValueStorage | null } = {}) {
    this.storage = storage;
    const loaded = this._load();
    this.muted = loaded.muted;
    this.explicitLocale = loaded.locale;
  }

  private _load(): { muted: boolean; locale: Locale | null } {
    try {
      const raw = this.storage?.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) return { muted: false, locale: null };
      const parsed = JSON.parse(raw) as StoredSettings;
      return {
        muted: Boolean(parsed?.muted),
        locale: isLocale(parsed?.locale) ? parsed.locale : null
      };
    } catch {
      return { muted: false, locale: null };
    }
  }

  private _save(): void {
    try {
      const payload: { muted: boolean; locale?: Locale } = { muted: this.muted };
      if (this.explicitLocale) payload.locale = this.explicitLocale;
      this.storage?.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage errors
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(val: boolean): boolean {
    this.muted = Boolean(val);
    this._save();
    return this.muted;
  }

  hasExplicitLocale(): boolean {
    return this.explicitLocale !== null;
  }

  getLocale(): Locale {
    return this.explicitLocale ?? detectBrowserLocale();
  }

  setLocale(val: Locale): Locale {
    this.explicitLocale = isLocale(val) ? val : 'en';
    this._save();
    return this.explicitLocale;
  }
}
