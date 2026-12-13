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
  private locale: Locale;

  constructor({ storage = createBrowserStorage() }: { storage?: KeyValueStorage | null } = {}) {
    this.storage = storage;
    const loaded = this._load();
    this.muted = loaded.muted;
    this.locale = loaded.locale;
  }

  private _load(): { muted: boolean; locale: Locale } {
    try {
      const raw = this.storage?.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) return { muted: false, locale: detectBrowserLocale() };
      const parsed = JSON.parse(raw) as StoredSettings;
      return {
        muted: Boolean(parsed?.muted),
        locale: isLocale(parsed?.locale) ? parsed.locale : detectBrowserLocale()
      };
    } catch {
      return { muted: false, locale: detectBrowserLocale() };
    }
  }

  private _save(): void {
    try {
      this.storage?.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify({ muted: this.muted, locale: this.locale })
      );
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

  getLocale(): Locale {
    return this.locale;
  }

  setLocale(val: Locale): Locale {
    this.locale = isLocale(val) ? val : 'en';
    this._save();
    return this.locale;
  }
}
