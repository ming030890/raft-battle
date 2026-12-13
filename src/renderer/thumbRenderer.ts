import { DEFAULT_RULES } from '../config/rules.ts';
import type { RaftBuild, Team } from '../engine/types.ts';
import {
  drawBarricade,
  drawCabin,
  drawRailSegment,
  drawRamProw,
  drawSoldierMascot
} from './mascots.ts';
import { drawSunlitOcean, drawTactileRaftHull } from './oceanArt.ts';

export function renderRaftThumb(
  canvas: HTMLCanvasElement,
  build: RaftBuild,
  team: Team = 0
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Sunny turquoise water backdrop with subtle caustics & glints
  drawSunlitOcean(ctx, w, h, 0.8, true);

  const cols = DEFAULT_RULES.cols;
  const rows = DEFAULT_RULES.rows;
  const padX = w * 0.14;
  const padTop = h * 0.18;
  const padBot = h * 0.15;
  const cell = Math.min((w - padX * 2) / cols, (h - padTop - padBot) / rows);
  const deckW = cell * cols;
  const deckH = cell * rows;
  const ox = (w - deckW) / 2;
  const oy = (h - deckH) / 2 + h * 0.01;

  // Tactile 2.5D wooden raft hull
  drawTactileRaftHull(ctx, {
    x: ox,
    y: oy,
    cols,
    rows,
    cell,
    team,
    time: 0.8,
    compact: true
  });

  // Flip row vertically if rendering rival facing down? No: keep uniform upright prow-at-top preview so cards are super easy to scan!
  const prowDir: -1 | 1 = team === 1 ? 1 : -1;
  const rowToY = (row: number) => (team === 1 ? oy + (rows - 1 - row + 0.5) * cell : oy + (row + 0.5) * cell);

  // Ram on prow
  if (build.ram) {
    const rx = ox + (build.ram.col + 0.5) * cell;
    const ry = team === 1 ? oy + deckH : oy;
    drawRamProw(ctx, rx, ry, cell, prowDir, team);
  }

  // Rails on side/rear edges
  for (const r of build.rails) {
    if (r.edge === 'left') {
      const yA = team === 1 ? oy + (rows - 1 - r.index) * cell : oy + r.index * cell;
      drawRailSegment(ctx, ox - 2, yA + 2, ox - 2, yA + cell - 2, Math.max(3, cell * 0.16), team);
    } else if (r.edge === 'right') {
      const yA = team === 1 ? oy + (rows - 1 - r.index) * cell : oy + r.index * cell;
      drawRailSegment(ctx, ox + deckW + 2, yA + 2, ox + deckW + 2, yA + cell - 2, Math.max(3, cell * 0.16), team);
    } else if (r.edge === 'rear') {
      const yRear = team === 1 ? oy - 2 : oy + deckH + 2;
      const xA = ox + r.index * cell;
      drawRailSegment(ctx, xA + 2, yRear, xA + cell - 2, yRear, Math.max(3, cell * 0.16), team);
    }
  }

  // Deck items
  for (const item of build.deck) {
    const cx = ox + (item.col + 0.5) * cell;
    const cy = rowToY(item.row);
    if (item.type === 'cabin') {
      drawCabin(ctx, team, cx, cy, cell * 0.92, 1, 0);
    } else if (item.type === 'barricade') {
      drawBarricade(ctx, team, cx, cy, cell * 0.88, 1);
    } else {
      drawSoldierMascot(ctx, item.type, team, cx, cy, cell * 0.88, {
        mood: 'idle',
        facingY: prowDir
      });
    }
  }
}
