import { normalizeDeckItem, normalizeRailItem, normalizeRamItem } from '../config/rules.ts';
import { encodeRaftBuild, sanitizeRaftName } from '../engine/buildCode.ts';
import { DEFAULT_PLAYER_RAFT } from '../engine/presets.ts';
import { createBrowserStorage, type KeyValueStorage } from './kvStorage.ts';
import type { DeckItem, RaftBuild, RailItem, RamItem } from '../engine/types.ts';

export const DOCK_STORAGE_KEY = 'tiny_raft_battle_rafts_v1';
export const MAX_SAVED_RAFTS = 12;

export interface SavedRaft {
  id: string;
  name: string;
  deck: DeckItem[];
  rails: RailItem[];
  ram: RamItem | null;
  updatedAt: number;
  isCustom: boolean;
}

export type RaftMutationResult =
  | { ok: true; raft: SavedRaft }
  | { ok: false; error: string };

function cloneBuildData(raw: Partial<RaftBuild> | null | undefined): {
  deck: DeckItem[];
  rails: RailItem[];
  ram: RamItem | null;
} {
  const deck = (Array.isArray(raw?.deck) ? raw.deck : [])
    .map((it) => normalizeDeckItem(it))
    .filter((it): it is DeckItem => Boolean(it));
  if (!deck.some((it) => it.type === 'cabin')) {
    deck.push({ type: 'cabin', col: 2, row: 3 });
  }
  const rails = (Array.isArray(raw?.rails) ? raw.rails : [])
    .map((r) => normalizeRailItem(r))
    .filter((r): r is RailItem => Boolean(r));
  const ram = normalizeRamItem(raw?.ram);
  return { deck, rails, ram };
}

export class DockStore {
  private storage: KeyValueStorage | null;
  private _defaultBuild: RaftBuild;
  private _idSeq = 1;
  private rafts: SavedRaft[] = [];
  private activeId: string | null = null;

  constructor({
    storage = createBrowserStorage(),
    defaultBuild = DEFAULT_PLAYER_RAFT
  }: {
    storage?: KeyValueStorage | null;
    defaultBuild?: RaftBuild;
  } = {}) {
    this.storage = storage;
    this._defaultBuild = defaultBuild || DEFAULT_PLAYER_RAFT;
    this._load();
  }

  private _nextId(): string {
    let id = `raft-${Date.now().toString(36)}-${this._idSeq++}`;
    while (this.rafts.some((r) => r.id === id)) {
      id = `raft-${Date.now().toString(36)}-${this._idSeq++}`;
    }
    return id;
  }

  private _seedDefault(): void {
    const data = cloneBuildData(this._defaultBuild);
    const seed: SavedRaft = {
      id: 'raft-starter',
      name: sanitizeRaftName(this._defaultBuild.name, 'My First Raft'),
      ...data,
      updatedAt: Date.now(),
      isCustom: false
    };
    this.rafts = [seed];
    this.activeId = seed.id;
  }

  private _load(): void {
    try {
      const raw = this.storage?.getItem(DOCK_STORAGE_KEY);
      if (!raw) {
        this._seedDefault();
        return;
      }
      const parsed = JSON.parse(raw) as { rafts?: unknown[]; activeId?: unknown };
      const list = Array.isArray(parsed?.rafts) ? parsed.rafts : [];
      const sanitized: SavedRaft[] = [];
      for (const rawEntry of list.slice(0, MAX_SAVED_RAFTS)) {
        if (!rawEntry || typeof rawEntry !== 'object') continue;
        const entry = rawEntry as Record<string, unknown>;
        const data = cloneBuildData(entry as Partial<RaftBuild>);
        const id = typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim() : this._nextId();
        if (sanitized.some((r) => r.id === id)) continue;
        sanitized.push({
          id,
          name: sanitizeRaftName(entry.name, 'Saved Raft'),
          ...data,
          updatedAt: Number(entry.updatedAt) || Date.now(),
          isCustom: entry.isCustom !== false
        });
      }
      if (sanitized.length === 0) {
        this._seedDefault();
        return;
      }
      this.rafts = sanitized;
      const reqId = typeof parsed?.activeId === 'string' ? parsed.activeId : null;
      this.activeId = sanitized.some((r) => r.id === reqId) ? reqId : sanitized[0].id;
    } catch {
      this._seedDefault();
    }
  }

  private _persist(): void {
    try {
      this.storage?.setItem(
        DOCK_STORAGE_KEY,
        JSON.stringify({ version: 1, activeId: this.activeId, rafts: this.rafts })
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  getRafts(): SavedRaft[] {
    return this.rafts;
  }

  getActiveRaft(): SavedRaft | null {
    return this.rafts.find((r) => r.id === this.activeId) ?? this.rafts[0] ?? null;
  }

  getRaftById(id: string): SavedRaft | null {
    return this.rafts.find((r) => r.id === id) ?? null;
  }

  hasCustomRafts(): boolean {
    if (this.rafts.length > 1) return true;
    const active = this.getActiveRaft();
    if (!active) return false;
    return active.isCustom || encodeRaftBuild(active) !== encodeRaftBuild(this._defaultBuild);
  }

  selectRaft(id: string): SavedRaft | null {
    const target = this.getRaftById(id);
    if (!target) return null;
    this.activeId = target.id;
    this._persist();
    return target;
  }

  saveActiveBuild(build: Partial<RaftBuild>, opts: { markCustom?: boolean } = {}): SavedRaft | null {
    const active = this.getActiveRaft();
    if (!active) return null;
    if (Array.isArray(build?.deck)) {
      const data = cloneBuildData(build);
      active.deck = data.deck;
      active.rails = data.rails;
      active.ram = data.ram;
    }
    if (build?.name) active.name = sanitizeRaftName(build.name, active.name);
    if (opts.markCustom !== false) active.isCustom = true;
    active.updatedAt = Date.now();
    this._persist();
    return active;
  }

  createRaft(
    opts: {
      name?: string;
      deck?: DeckItem[];
      rails?: RailItem[];
      ram?: RamItem | null;
      isCustom?: boolean;
      select?: boolean;
    } = {}
  ): RaftMutationResult {
    if (this.rafts.length >= MAX_SAVED_RAFTS) {
      return { ok: false, error: `Max ${MAX_SAVED_RAFTS} saved rafts reached — delete one first.` };
    }
    const data = cloneBuildData({
      deck: opts.deck && opts.deck.length > 0 ? opts.deck : [{ type: 'cabin', col: 2, row: 3 }],
      rails: opts.rails ?? [],
      ram: opts.ram ?? null
    });
    const raft: SavedRaft = {
      id: this._nextId(),
      name: sanitizeRaftName(opts.name, `Raft #${this.rafts.length + 1}`),
      ...data,
      updatedAt: Date.now(),
      isCustom: opts.isCustom !== false
    };
    this.rafts.push(raft);
    if (opts.select !== false) this.activeId = raft.id;
    this._persist();
    return { ok: true, raft };
  }

  renameRaft(id: string, name: string): SavedRaft | null {
    const target = this.getRaftById(id);
    if (!target) return null;
    target.name = sanitizeRaftName(name, target.name);
    target.isCustom = true;
    target.updatedAt = Date.now();
    this._persist();
    return target;
  }

  deleteRaft(id: string): { deleted: boolean; replacement: SavedRaft | null } {
    const idx = this.rafts.findIndex((r) => r.id === id);
    if (idx === -1) return { deleted: false, replacement: null };
    this.rafts.splice(idx, 1);
    if (this.rafts.length === 0) this._seedDefault();
    else if (this.activeId === id) this.activeId = this.rafts[Math.max(0, idx - 1)].id;
    this._persist();
    return { deleted: true, replacement: this.getActiveRaft() };
  }

  importRaft(build: RaftBuild, opts: { name?: string } = {}): RaftMutationResult {
    return this.createRaft({
      name: opts.name || build.name || 'Imported Raft',
      deck: build.deck,
      rails: build.rails,
      ram: build.ram,
      isCustom: true,
      select: true
    });
  }

  reset(): SavedRaft {
    this._seedDefault();
    this._persist();
    return this.rafts[0];
  }
}
