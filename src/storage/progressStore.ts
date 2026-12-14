import { createBrowserStorage, type KeyValueStorage } from './kvStorage.ts';

export const PROGRESS_STORAGE_KEY = 'tiny_raft_battle_progress_v1';

export class ProgressStore {
  private storage: KeyValueStorage | null;
  private beaten: Set<string>;

  constructor({ storage = createBrowserStorage() }: { storage?: KeyValueStorage | null } = {}) {
    this.storage = storage;
    this.beaten = this._load();
  }

  private _load(): Set<string> {
    try {
      const raw = this.storage?.getItem(PROGRESS_STORAGE_KEY);
      if (!raw) return new Set();
      const parsed = JSON.parse(raw) as { beaten?: unknown };
      return new Set(Array.isArray(parsed?.beaten) ? parsed.beaten.filter((x): x is string => typeof x === 'string') : []);
    } catch {
      return new Set();
    }
  }

  private _persist(): void {
    try {
      this.storage?.setItem(PROGRESS_STORAGE_KEY, JSON.stringify({ beaten: [...this.beaten] }));
    } catch {
      // Ignore storage errors
    }
  }

  getBeatenIds(): Set<string> {
    return new Set(this.beaten);
  }

  hasBeaten(id: string): boolean {
    return this.beaten.has(id);
  }

  markBeaten(id: string): boolean {
    if (this.beaten.has(id)) return false;
    this.beaten.add(id);
    this._persist();
    return true;
  }

  reset(): void {
    this.beaten.clear();
    this._persist();
  }
}
