import { COMPONENTS, DEFAULT_RULES } from '../config/rules.ts';
import { mirrorRaftHorizontal } from '../engine/buildCode.ts';
import { validateRaftBuild } from '../engine/validation.ts';
import type {
  DeckItem,
  DeckUnitType,
  RaftBuild,
  RailEdge,
  RailItem,
  RamItem,
  ValidationResult
} from '../engine/types.ts';

function cloneBuild(build: RaftBuild): RaftBuild {
  return {
    name: build.name,
    deck: build.deck.map((d) => ({ ...d })),
    rails: build.rails.map((r) => ({ ...r })),
    ram: build.ram ? { ...build.ram } : null
  };
}

export class WorkshopState {
  build: RaftBuild;
  private undoStack: RaftBuild[] = [];
  private redoStack: RaftBuild[] = [];

  constructor(initial: RaftBuild) {
    this.build = cloneBuild(initial);
  }

  get canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  get canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  private pushHistory(): void {
    this.undoStack.push(cloneBuild(this.build));
    if (this.undoStack.length > 50) this.undoStack.shift();
    this.redoStack = [];
  }

  loadBuild(next: RaftBuild): void {
    this.build = cloneBuild(next);
    this.undoStack = [];
    this.redoStack = [];
  }

  getValidation(): ValidationResult {
    return validateRaftBuild(this.build);
  }

  getDeckItemAt(col: number, row: number): DeckItem | null {
    return this.build.deck.find((d) => d.col === col && d.row === row) ?? null;
  }

  getRailAt(edge: RailEdge, index: number): RailItem | null {
    return this.build.rails.find((r) => r.edge === edge && r.index === index) ?? null;
  }

  hasRamAt(col: number): boolean {
    return this.build.ram?.col === col;
  }

  placeDeckUnit(type: DeckUnitType, col: number, row: number): { ok: boolean; reason?: string } {
    if (col < 0 || col >= DEFAULT_RULES.cols || row < 0 || row >= DEFAULT_RULES.rows) {
      return { ok: false, reason: 'Outside raft deck.' };
    }
    const existing = this.getDeckItemAt(col, row);
    if (type === 'cabin') {
      if (existing && existing.type === 'cabin') return { ok: true };
      const next = cloneBuild(this.build);
      const cabinIdx = next.deck.findIndex((d) => d.type === 'cabin');
      const targetIdx = next.deck.findIndex((d) => d.col === col && d.row === row);
      if (cabinIdx !== -1 && targetIdx !== -1) {
        // Swap Cabin with existing piece cleanly
        const oldCol = next.deck[cabinIdx].col;
        const oldRow = next.deck[cabinIdx].row;
        next.deck[cabinIdx].col = col;
        next.deck[cabinIdx].row = row;
        next.deck[targetIdx].col = oldCol;
        next.deck[targetIdx].row = oldRow;
      } else if (cabinIdx !== -1) {
        next.deck[cabinIdx].col = col;
        next.deck[cabinIdx].row = row;
      } else {
        next.deck.push({ type: 'cabin', col, row });
      }
      this.pushHistory();
      this.build = next;
      return { ok: true };
    }

    if (existing && existing.type === 'cabin') {
      return { ok: false, reason: "Move Captain's Cabin first — it cannot be overwritten." };
    }
    if (existing && existing.type === type) {
      return { ok: true };
    }

    const currentCost = this.getValidation().spent;
    const oldCost = existing ? COMPONENTS[existing.type].cost : 0;
    const newCost = COMPONENTS[type].cost;
    if (currentCost - oldCost + newCost > DEFAULT_RULES.budget) {
      return { ok: false, reason: `Not enough gold (need ${newCost}g).` };
    }

    this.pushHistory();
    this.build.deck = this.build.deck.filter((d) => !(d.col === col && d.row === row));
    this.build.deck.push({ type, col, row });
    return { ok: true };
  }

  moveDeckItem(fromCol: number, fromRow: number, toCol: number, toRow: number): { ok: boolean; reason?: string } {
    if (fromCol === toCol && fromRow === toRow) return { ok: true };
    const src = this.getDeckItemAt(fromCol, fromRow);
    if (!src) return { ok: false, reason: 'Nothing to move.' };
    if (toCol < 0 || toCol >= DEFAULT_RULES.cols || toRow < 0 || toRow >= DEFAULT_RULES.rows) {
      return { ok: false, reason: 'Outside raft deck.' };
    }
    this.pushHistory();
    const dst = this.getDeckItemAt(toCol, toRow);
    if (dst) {
      dst.col = fromCol;
      dst.row = fromRow;
    }
    src.col = toCol;
    src.row = toRow;
    return { ok: true };
  }

  removeDeckItem(col: number, row: number): { ok: boolean; reason?: string } {
    const existing = this.getDeckItemAt(col, row);
    if (!existing) return { ok: false, reason: 'Tile is already empty.' };
    if (existing.type === 'cabin') {
      return { ok: false, reason: "Captain's Cabin is mandatory — tap Move to relocate it!" };
    }
    this.pushHistory();
    this.build.deck = this.build.deck.filter((d) => !(d.col === col && d.row === row));
    return { ok: true };
  }

  placeRail(edge: RailEdge, index: number): { ok: boolean; reason?: string } {
    const max = edge === 'rear' ? DEFAULT_RULES.cols : DEFAULT_RULES.rows;
    if (index < 0 || index >= max) return { ok: false, reason: 'Invalid rail slot.' };
    if (this.getRailAt(edge, index)) {
      // Clicking an existing rail with rail tool toggles it off cleanly
      return this.removeRail(edge, index);
    }
    const cost = COMPONENTS.rail.cost;
    if (this.getValidation().spent + cost > DEFAULT_RULES.budget) {
      return { ok: false, reason: `Not enough gold (Rail costs ${cost}g).` };
    }
    this.pushHistory();
    this.build.rails.push({ edge, index });
    return { ok: true };
  }

  removeRail(edge: RailEdge, index: number): { ok: boolean; reason?: string } {
    if (!this.getRailAt(edge, index)) return { ok: false, reason: 'No rail on that edge.' };
    this.pushHistory();
    this.build.rails = this.build.rails.filter((r) => !(r.edge === edge && r.index === index));
    return { ok: true };
  }

  placeRam(col: number): { ok: boolean; reason?: string } {
    if (col < 0 || col >= DEFAULT_RULES.cols) return { ok: false, reason: 'Invalid prow column.' };
    if (this.build.ram && this.build.ram.col === col) {
      return this.removeRam();
    }
    const alreadyHasRam = Boolean(this.build.ram);
    const cost = COMPONENTS.ram.cost;
    if (!alreadyHasRam && this.getValidation().spent + cost > DEFAULT_RULES.budget) {
      return { ok: false, reason: `Not enough gold (Ram costs ${cost}g).` };
    }
    this.pushHistory();
    this.build.ram = { col } satisfies RamItem;
    return { ok: true };
  }

  removeRam(): { ok: boolean; reason?: string } {
    if (!this.build.ram) return { ok: false, reason: 'No Battering Ram mounted.' };
    this.pushHistory();
    this.build.ram = null;
    return { ok: true };
  }

  mirrorHorizontal(): void {
    this.pushHistory();
    this.build = mirrorRaftHorizontal(this.build);
  }

  clearBuild(): boolean {
    const cabin = this.build.deck.find((d) => d.type === 'cabin') ?? { type: 'cabin' as const, col: 2, row: 3 };
    const alreadyClear =
      this.build.deck.length === 1 &&
      this.build.deck[0].type === 'cabin' &&
      this.build.rails.length === 0 &&
      this.build.ram === null;
    if (alreadyClear) return false;
    this.pushHistory();
    this.build = {
      name: this.build.name,
      deck: [{ ...cabin }],
      rails: [],
      ram: null
    };
    return true;
  }

  undo(): boolean {
    const prev = this.undoStack.pop();
    if (!prev) return false;
    this.redoStack.push(cloneBuild(this.build));
    this.build = prev;
    return true;
  }

  redo(): boolean {
    const next = this.redoStack.pop();
    if (!next) return false;
    this.undoStack.push(cloneBuild(this.build));
    this.build = next;
    return true;
  }
}
