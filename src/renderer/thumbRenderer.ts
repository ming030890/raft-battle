import { DEFAULT_RULES } from '../config/rules.ts';
import { OCEAN_THEME } from '../config/themes.ts';
import type { RaftBuild, Team } from '../engine/types.ts';
import {
  drawBarricade,
  drawCabin,
  drawRailSegment,
  drawRamProw,
  drawSoldierMascot,
  roundRectPath
} from './mascots.ts';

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

  // Sunny turquoise water backdrop
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, OCEAN_THEME.seaTop);
  grad.addColorStop(1, OCEAN_THEME.seaDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Tiny wave sparkles
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = Math.max(1.2, w * 0.015);
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const wy = h * (0.14 + i * 0.24);
    const wx = w * (0.1 + (i % 2) * 0.66);
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(wx + w * 0.07, wy - 3, wx + w * 0.14, wy);
    ctx.stroke();
  }

  const cols = DEFAULT_RULES.cols;
  const rows = DEFAULT_RULES.rows;
  const padX = w * 0.14;
  const padTop = h * 0.18;
  const padBot = h * 0.14;
  const cell = Math.min((w - padX * 2) / cols, (h - padTop - padBot) / rows);
  const deckW = cell * cols;
  const deckH = cell * rows;
  const ox = (w - deckW) / 2;
  const oy = (h - deckH) / 2 + h * 0.02;

  // Wooden raft deck
  ctx.fillStyle = 'rgba(20, 74, 102, 0.32)';
  roundRectPath(ctx, ox - 3, oy + 2, deckW + 6, deckH + 5, 8);
  ctx.fill();

  ctx.fillStyle = OCEAN_THEME.woodDeckA;
  ctx.strokeStyle = OCEAN_THEME.outline;
  ctx.lineWidth = Math.max(1.6, cell * 0.08);
  roundRectPath(ctx, ox - 2, oy - 2, deckW + 4, deckH + 4, 7);
  ctx.fill();
  ctx.stroke();

  // Subtle planks
  ctx.strokeStyle = 'rgba(130, 84, 46, 0.28)';
  ctx.lineWidth = 1;
  for (let r = 1; r < rows; r++) {
    ctx.beginPath();
    ctx.moveTo(ox, oy + r * cell);
    ctx.lineTo(ox + deckW, oy + r * cell);
    ctx.stroke();
  }
  for (let c = 1; c < cols; c++) {
    ctx.beginPath();
    ctx.moveTo(ox + c * cell, oy);
    ctx.lineTo(ox + c * cell, oy + deckH);
    ctx.stroke();
  }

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
