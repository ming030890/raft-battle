import { createBrowserStorage, type KeyValueStorage } from './kvStorage.ts';

export const SETTINGS_STORAGE_KEY = 'tiny_raft_battle_settings_v1';

export class SettingsStore {
  private storage: KeyValueStorage | null;
  private muted: boolean;

  constructor({ storage = createBrowserStorage() }: { storage?: KeyValueStorage | null } = {}) {
    this.storage = storage;
    this.muted = this._load();
  }

  private _load(): boolean {
    try {
      const raw = this.storage?.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw) as { muted?: unknown };
      return Boolean(parsed?.muted);
    } catch {
      return false;
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(val: boolean): boolean {
    this.muted = Boolean(val);
    try {
      this.storage?.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ muted: this.muted }));
    } catch {
      // Ignore storage errors
    }
    return this.muted;
  }
}
