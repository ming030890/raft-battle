import {
  COMPONENTS,
  DEFAULT_RULES,
  isSoldierType,
  normalizeDeckItem,
  normalizeRailItem,
  normalizeRamItem
} from '../config/rules.ts';
import type {
  DeckItem,
  RaftBuild,
  RailItem,
  RulesConfig,
  ValidationError,
  ValidationResult
} from './types.ts';

export function deckKey(col: number, row: number): string {
  return `${col},${row}`;
}

export function railKey(edge: string, index: number): string {
  return `${edge}:${index}`;
}

export function validateRaftBuild(
  build: Partial<RaftBuild> | null | undefined,
  rules: RulesConfig = DEFAULT_RULES,
  opts: { ignoreBudget?: boolean } = {}
): ValidationResult {
  const errors: ValidationError[] = [];
  const rawDeck = Array.isArray(build?.deck) ? build.deck : [];
  const rawRails = Array.isArray(build?.rails) ? build.rails : [];

  const seenDeck = new Set<string>();
  const deckItems: DeckItem[] = [];
  let spent = 0;
  let cabinCount = 0;
  let soldierCount = 0;

  for (const raw of rawDeck) {
    const item = normalizeDeckItem(raw);
    if (!item) {
      errors.push({ code: 'INVALID_UNIT', message: 'Unknown deck component or coordinate.' });
      continue;
    }
    if (item.col < 0 || item.col >= rules.cols || item.row < 0 || item.row >= rules.rows) {
      errors.push({
        code: 'OUT_OF_BOUNDS',
        message: `${COMPONENTS[item.type].shortName} at (${item.col}, ${item.row}) is outside the ${rules.cols}×${rules.rows} raft deck.`,
        cell: { col: item.col, row: item.row }
      });
      continue;
    }
    const key = deckKey(item.col, item.row);
    if (seenDeck.has(key)) {
      errors.push({
        code: 'OVERLAP',
        message: `Deck tile (${item.col}, ${item.row}) already holds a component.`,
        cell: { col: item.col, row: item.row }
      });
      continue;
    }
    seenDeck.add(key);
    deckItems.push(item);

    spent += COMPONENTS[item.type].cost;
    if (item.type === 'cabin') cabinCount++;
    else if (isSoldierType(item.type)) soldierCount++;
  }

  const seenRails = new Set<string>();
  const validRails: RailItem[] = [];
  for (const raw of rawRails) {
    const rail = normalizeRailItem(raw);
    if (!rail) {
      errors.push({ code: 'INVALID_RAIL', message: 'Rails are restricted to side and rear edges.' });
      continue;
    }
    const maxIdx = rail.edge === 'rear' ? rules.cols - 1 : rules.rows - 1;
    if (rail.index < 0 || rail.index > maxIdx) {
      errors.push({
        code: 'RAIL_OUT_OF_BOUNDS',
        message: `Rail on ${rail.edge} edge slot ${rail.index} is out of bounds.`
      });
      continue;
    }
    const key = railKey(rail.edge, rail.index);
    if (seenRails.has(key)) {
      errors.push({ code: 'RAIL_OVERLAP', message: `Duplicate rail on ${rail.edge} edge slot ${rail.index}.` });
      continue;
    }
    seenRails.add(key);
    validRails.push(rail);
    spent += COMPONENTS.rail.cost;
  }

  let hasRam = false;
  if (build?.ram !== null && build?.ram !== undefined) {
    const ram = normalizeRamItem(build.ram);
    if (!ram || ram.col < 0 || ram.col >= rules.cols) {
      errors.push({ code: 'INVALID_RAM', message: 'Ram must be mounted on a valid front prow column (0..4).' });
    } else {
      hasRam = true;
      spent += COMPONENTS.ram.cost;
    }
  }

  if (cabinCount === 0) {
    errors.push({ code: 'NO_CABIN', message: "Every raft must include 1 Captain's Cabin." });
  } else if (cabinCount > 1) {
    errors.push({ code: 'MULTI_CABIN', message: "Only 1 Captain's Cabin is allowed per raft." });
  }

  // Boarding accessibility check: at least 1 front-row (row 0) tile must be open (not Barricade or Cabin)
  const blockedProwCols = new Set<number>();
  for (const it of deckItems) {
    if (it.row === 0 && (it.type === 'barricade' || it.type === 'cabin')) {
      blockedProwCols.add(it.col);
    }
  }
  const openProwCount = rules.cols - blockedProwCols.size;
  if (openProwCount < 1) {
    errors.push({
      code: 'NO_BOARDING_ROUTE',
      message: 'Keep at least 1 front-row deck tile open (no Wall/Cabin) for boarding routes!'
    });
  }

  if (!opts.ignoreBudget && spent > rules.budget) {
    errors.push({
      code: 'OVER_BUDGET',
      message: `Raft costs ${spent}g, exceeding the ${rules.budget}g budget.`
    });
  }

  return {
    valid: errors.length === 0,
    spent,
    remaining: rules.budget - spent,
    soldierCount,
    railCount: validRails.length,
    hasRam,
    openProwCount,
    errors
  };
}
