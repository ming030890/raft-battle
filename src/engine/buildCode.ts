import {
  COMPONENTS,
  DECK_UNIT_ORDER,
  DEFAULT_RULES,
  RAIL_EDGE_ORDER,
  normalizeDeckItem,
  normalizeRailItem,
  normalizeRamItem
} from '../config/rules.ts';
import { validateRaftBuild } from './validation.ts';
import type {
  BuildSummary,
  ComponentType,
  DeckItem,
  RaftBuild,
  RailEdge,
  RailItem,
  ShareParseResult
} from './types.ts';

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  let b64: string;
  if (typeof btoa === 'function') b64 = btoa(bin);
  else b64 = Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array | null {
  try {
    let b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    if (typeof atob === 'function') {
      const bin = atob(b64);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }
    return new Uint8Array(Buffer.from(b64, 'base64'));
  } catch {
    return null;
  }
}

function crc8(bytes: Uint8Array): number {
  let crc = 0x5a;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i];
    for (let b = 0; b < 8; b++) {
      crc = (crc & 0x80) !== 0 ? ((crc << 1) ^ 0x07) & 0xff : (crc << 1) & 0xff;
    }
  }
  return crc;
}

function sortDeck(a: DeckItem, b: DeckItem): number {
  if (a.row !== b.row) return a.row - b.row;
  if (a.col !== b.col) return a.col - b.col;
  return DECK_UNIT_ORDER.indexOf(a.type) - DECK_UNIT_ORDER.indexOf(b.type);
}

function sortRails(a: RailItem, b: RailItem): number {
  const ea = RAIL_EDGE_ORDER.indexOf(a.edge);
  const eb = RAIL_EDGE_ORDER.indexOf(b.edge);
  if (ea !== eb) return ea - eb;
  return a.index - b.index;
}

// TR1- compact binary layout (simVersion 1, deck types 0..7):
// [0] simVersion (1)
// [1] deckCount (0..20)
// [2] railCount (0..13)
// [3] ramByte: 0xff if null, else ram.col (0..4)
// [4 .. 4+deckCount-1] deckByte: (typeIdx 3b << 5) | (col 3b << 2) | (row 2b)
// [next railCount bytes] railByte: (edgeIdx 2b << 3) | (index 3b)
// [last] crc8
//
// TR2- extended binary layout (simVersion 2, deck types 0..255):
// [0] simVersion (2)
// [1] deckCount (0..20)
// [2] railCount (0..13)
// [3] ramByte: 0xff if null, else ram.col (0..4)
// [4 .. 4+deckCount*2-1] 2 bytes per deck item: [typeIdx, (col 3b << 2) | (row 2b)]
// [next railCount bytes] railByte: (edgeIdx 2b << 3) | (index 3b)
// [last] crc8
export function encodeRaftBuild(build: Partial<RaftBuild> | null | undefined): string {
  const deck = (Array.isArray(build?.deck) ? build.deck : [])
    .map((it) => normalizeDeckItem(it))
    .filter((it): it is DeckItem => Boolean(it))
    .sort(sortDeck)
    .slice(0, 20);
  const rails = (Array.isArray(build?.rails) ? build.rails : [])
    .map((it) => normalizeRailItem(it))
    .filter((it): it is RailItem => Boolean(it))
    .sort(sortRails)
    .slice(0, 13);
  const ram = normalizeRamItem(build?.ram);

  const needsV2 = deck.some((it) => DECK_UNIT_ORDER.indexOf(it.type) >= 8);

  if (!needsV2) {
    const raw = new Uint8Array(5 + deck.length + rails.length);
    raw[0] = DEFAULT_RULES.simVersion;
    raw[1] = deck.length;
    raw[2] = rails.length;
    raw[3] = ram ? ram.col & 0x07 : 0xff;

    let off = 4;
    for (const it of deck) {
      const typeIdx = Math.max(0, DECK_UNIT_ORDER.indexOf(it.type)) & 0x07;
      const col = Math.max(0, Math.min(4, it.col)) & 0x07;
      const row = Math.max(0, Math.min(3, it.row)) & 0x03;
      raw[off++] = (typeIdx << 5) | (col << 2) | row;
    }
    for (const r of rails) {
      const edgeIdx = Math.max(0, RAIL_EDGE_ORDER.indexOf(r.edge)) & 0x03;
      const idx = Math.max(0, Math.min(4, r.index)) & 0x07;
      raw[off++] = (edgeIdx << 3) | idx;
    }

    raw[raw.length - 1] = crc8(raw.subarray(0, raw.length - 1));
    return `TR1-${toBase64Url(raw)}`;
  }

  const raw = new Uint8Array(5 + deck.length * 2 + rails.length);
  raw[0] = 2;
  raw[1] = deck.length;
  raw[2] = rails.length;
  raw[3] = ram ? ram.col & 0x07 : 0xff;

  let off = 4;
  for (const it of deck) {
    const typeIdx = Math.max(0, DECK_UNIT_ORDER.indexOf(it.type)) & 0xff;
    const col = Math.max(0, Math.min(4, it.col)) & 0x07;
    const row = Math.max(0, Math.min(3, it.row)) & 0x03;
    raw[off++] = typeIdx;
    raw[off++] = (col << 2) | row;
  }
  for (const r of rails) {
    const edgeIdx = Math.max(0, RAIL_EDGE_ORDER.indexOf(r.edge)) & 0x03;
    const idx = Math.max(0, Math.min(4, r.index)) & 0x07;
    raw[off++] = (edgeIdx << 3) | idx;
  }

  raw[raw.length - 1] = crc8(raw.subarray(0, raw.length - 1));
  return `TR2-${toBase64Url(raw)}`;
}

export function decodeRaftBuild(
  code: string
): { ok: true; build: RaftBuild; validation: ReturnType<typeof validateRaftBuild> } | { ok: false; error: string } {
  const trimmed = String(code || '').trim();
  const isV1 = trimmed.startsWith('TR1-');
  const isV2 = trimmed.startsWith('TR2-');
  if (!isV1 && !isV2) {
    return { ok: false, error: 'Raft code must start with "TR1-" or "TR2-".' };
  }
  const bytes = fromBase64Url(trimmed.slice(4));
  if (!bytes || bytes.length < 5) {
    return { ok: false, error: 'Invalid or corrupted raft code.' };
  }
  const expectedVer = isV2 ? 2 : DEFAULT_RULES.simVersion;
  if (bytes[0] !== expectedVer) {
    return { ok: false, error: `Unsupported simulation version: ${bytes[0]}.` };
  }
  const deckCount = bytes[1];
  const railCount = bytes[2];
  const expectedLen = isV2 ? 5 + deckCount * 2 + railCount : 5 + deckCount + railCount;
  if (bytes.length !== expectedLen) {
    return { ok: false, error: 'Raft code length mismatch.' };
  }
  const expectedCrc = bytes[bytes.length - 1];
  if (expectedCrc !== crc8(bytes.subarray(0, bytes.length - 1))) {
    return { ok: false, error: 'Checksum mismatch: raft code was modified.' };
  }

  const ramByte = bytes[3];
  const ram = ramByte === 0xff ? null : { col: ramByte & 0x07 };

  const deck: DeckItem[] = [];
  let off = 4;
  if (isV2) {
    for (let i = 0; i < deckCount; i++) {
      const typeIdx = bytes[off++];
      const posByte = bytes[off++];
      const type = DECK_UNIT_ORDER[typeIdx];
      if (!type) return { ok: false, error: 'Unknown deck unit in raft code.' };
      deck.push({ type, col: (posByte >> 2) & 0x07, row: posByte & 0x03 });
    }
  } else {
    for (let i = 0; i < deckCount; i++) {
      const b = bytes[off++];
      const type = DECK_UNIT_ORDER[(b >> 5) & 0x07];
      if (!type) return { ok: false, error: 'Unknown deck unit in raft code.' };
      deck.push({ type, col: (b >> 2) & 0x07, row: b & 0x03 });
    }
  }

  const rails: RailItem[] = [];
  for (let i = 0; i < railCount; i++) {
    const b = bytes[off++];
    const edge = RAIL_EDGE_ORDER[(b >> 3) & 0x03];
    if (!edge) return { ok: false, error: 'Unknown rail edge in raft code.' };
    rails.push({ edge, index: b & 0x07 });
  }

  const build: RaftBuild = { deck, rails, ram };
  const validation = validateRaftBuild(build);
  return { ok: true, build, validation };
}

export function mirrorRaftHorizontal(build: RaftBuild): RaftBuild {
  const maxCol = DEFAULT_RULES.cols - 1;
  const deck = (build.deck || []).map((it) => ({
    type: it.type,
    col: maxCol - it.col,
    row: it.row
  }));
  const rails = (build.rails || []).map((r): RailItem => {
    if (r.edge === 'left') return { edge: 'right' as RailEdge, index: r.index };
    if (r.edge === 'right') return { edge: 'left' as RailEdge, index: r.index };
    return { edge: 'rear', index: maxCol - r.index };
  });
  const ram = build.ram ? { col: maxCol - build.ram.col } : null;
  return { name: build.name, deck, rails, ram };
}

export function sanitizeRaftName(raw: unknown, fallback = 'My Battle Raft'): string {
  const cleaned = String(raw || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/["<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 26);
  return cleaned || fallback;
}

export function summarizeRaftBuild(build: Partial<RaftBuild> | null | undefined): BuildSummary {
  const val = validateRaftBuild(build);
  const counts: Partial<Record<ComponentType, number>> = {};
  for (const it of build?.deck || []) {
    counts[it.type] = (counts[it.type] || 0) + 1;
  }
  if (build?.rails?.length) counts.rail = build.rails.length;
  if (build?.ram) counts.ram = 1;

  const parts: string[] = [];
  for (const type of ['ram', 'cannon', 'bomber', 'knight', 'ninja', 'archer', 'shield', 'swordsman', 'barricade', 'rail'] as const) {
    const n = counts[type];
    if (n) parts.push(`${n}× ${COMPONENTS[type].shortName}`);
  }
  return {
    valid: val.valid,
    spent: val.spent,
    remaining: val.remaining,
    soldierCount: val.soldierCount,
    railCount: val.railCount,
    hasRam: val.hasRam,
    counts,
    summaryText: parts.join(' · ') || 'Cabin Only'
  };
}

export function buildRaftShareUrl(baseUrl: string, build: Partial<RaftBuild> | null | undefined): string {
  const code = encodeRaftBuild(build);
  const name = sanitizeRaftName(build?.name, '');
  const hash = name ? `#c=${code}&n=${encodeURIComponent(name)}` : `#c=${code}`;
  if (!baseUrl || /^about:/i.test(baseUrl)) return hash;
  return `${String(baseUrl).split('#')[0]}${hash}`;
}

export function formatRaftChallenge(build: Partial<RaftBuild> | null | undefined): string {
  const name = sanitizeRaftName(build?.name, 'My Battle Raft');
  const code = encodeRaftBuild(build);
  return `Can your chibi crew sink my "${name}" in Tiny Raft Battle?\nPaste this code into Friend Duel: ${code}`;
}

function tryExtractUrlParams(text: string): { code: string; name: string } | null {
  const candidates: string[] = [];
  const hashIdx = text.indexOf('#');
  if (hashIdx !== -1) candidates.push(text.slice(hashIdx + 1));
  const queryIdx = text.indexOf('?');
  if (queryIdx !== -1) candidates.push(text.slice(queryIdx + 1));

  for (const rawQs of candidates) {
    const trimmedQs = rawQs.split(/\s/)[0];
    try {
      const params = new URLSearchParams(trimmedQs);
      const code = params.get('c') || params.get('code');
      if (code && /^TR[12]-[A-Za-z0-9_-]+$/.test(code)) {
        return {
          code,
          name: sanitizeRaftName(params.get('n') || params.get('name') || '', "Friend's Raft")
        };
      }
    } catch {
      // ignore malformed URL params
    }
  }
  return null;
}

export function parseRaftShareInput(rawInput: string): ShareParseResult {
  const raw = String(rawInput || '').trim();
  if (!raw) return { ok: false, error: 'Paste a raft code, invite text, or challenge link first.' };

  let candidateCode: string | null = null;
  let extractedName = '';

  const fromUrl = tryExtractUrlParams(raw);
  if (fromUrl) {
    candidateCode = fromUrl.code;
    extractedName = fromUrl.name;
  }
  if (!candidateCode) {
    const m = raw.match(/TR[12]-[A-Za-z0-9_-]+/);
    if (m) candidateCode = m[0];
  }
  if (!candidateCode) {
    return { ok: false, error: 'No Tiny Raft Battle code (TR1-/TR2-...) found in that message.' };
  }
  if (!extractedName) {
    const q = raw.match(/"([^"\n]{1,26})"/);
    if (q) extractedName = sanitizeRaftName(q[1], "Friend's Raft");
  }

  const decoded = decodeRaftBuild(candidateCode);
  if (!decoded.ok) return { ok: false, error: decoded.error };

  const build: RaftBuild = {
    name: extractedName || "Friend's Raft",
    deck: decoded.build.deck,
    rails: decoded.build.rails,
    ram: decoded.build.ram
  };
  return {
    ok: true,
    code: candidateCode,
    build,
    validation: decoded.validation,
    summary: summarizeRaftBuild(build)
  };
}
