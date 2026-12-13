import { COMPONENTS, DEFAULT_RULES, isDeckUnitType } from '../config/rules.ts';
import { OCEAN_THEME } from '../config/themes.ts';
import type { DeckUnitType, RaftBuild, RailEdge, ToolType } from '../engine/types.ts';
import {
  drawBarricade,
  drawCabin,
  drawRailSegment,
  drawRamProw,
  drawSoldierMascot,
  roundRectPath
} from './mascots.ts';
import { drawSunlitOcean, drawTactileRaftHull } from './oceanArt.ts';

export type WorkshopSelection =
  | { kind: 'deck'; zone: 'player' | 'enemy'; col: number; row: number }
  | { kind: 'rail'; zone: 'player'; edge: RailEdge; index: number }
  | { kind: 'ram'; zone: 'player'; col: number }
  | null;

export interface WorkshopHitTarget {
  kind: 'deck' | 'rail' | 'ram';
  zone: 'player' | 'enemy';
  col?: number;
  row?: number;
  edge?: RailEdge;
  index?: number;
}

export interface WorkshopDragState {
  fromCol: number;
  fromRow: number;
  type: DeckUnitType;
  clientX: number;
  clientY: number;
  targetCol?: number;
  targetRow?: number;
}

export interface WorkshopRenderState {
  playerBuild: RaftBuild;
  enemyBuild: RaftBuild;
  activeTool: ToolType;
  selected: WorkshopSelection;
  hovered?: WorkshopHitTarget | null;
  drag?: WorkshopDragState | null;
  moveMode: boolean;
  openProwCount: number;
  time: number;
  channelLabel?: string;
}

export class WorkshopRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private cell = 48;
  private deckLeft = 0;
  private enemyTop = 0;
  private playerTop = 0;
  private gapHeight = 36;
  private cssW = 360;
  private cssH = 440;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not acquire 2D canvas context');
    this.ctx = ctx;
  }

  private computeLayout(): void {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cssW = Math.max(240, Math.round(rect.width));
    this.cssH = Math.max(240, Math.round(rect.height));
    const pw = Math.round(this.cssW * dpr);
    const ph = Math.round(this.cssH * dpr);
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = pw;
      this.canvas.height = ph;
    }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cols = DEFAULT_RULES.cols;
    const rows = DEFAULT_RULES.rows;
    // Need room for 5 cols + left/right rail rim (~1.1 cells total) horizontally
    // and 4 enemy rows + ocean channel (~1.25 cells) + 4 player rows + rear rail rim (~0.65 cells) vertically
    const cellW = (this.cssW - 20) / (cols + 1.15);
    const cellH = (this.cssH - 18) / (rows * 2 + 2.35);
    this.cell = Math.max(22, Math.floor(Math.min(cellW, cellH)));
    const deckW = this.cell * cols;
    this.gapHeight = Math.round(this.cell * 1.5);
    const totalH = this.cell * rows * 2 + this.gapHeight;
    this.deckLeft = Math.round((this.cssW - deckW) / 2);
    this.enemyTop = Math.round((this.cssH - totalH) / 2);
    this.playerTop = this.enemyTop + this.cell * rows + this.gapHeight;
  }

  screenToHitTarget(clientX: number, clientY: number, activeTool: ToolType): WorkshopHitTarget | null {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const cols = DEFAULT_RULES.cols;
    const rows = DEFAULT_RULES.rows;
    const c = this.cell;
    const deckW = cols * c;
    const deckH = rows * c;

    // 1. Check Player Prow Ram slots (right above player row 0)
    const prowBandTop = this.playerTop - c * 0.58;
    const prowBandBot = activeTool === 'ram' ? this.playerTop + c * 0.45 : this.playerTop + c * 0.14;
    if (y >= prowBandTop && y <= prowBandBot && x >= this.deckLeft - c * 0.15 && x <= this.deckLeft + deckW + c * 0.15) {
      const col = Math.max(0, Math.min(cols - 1, Math.floor((x - this.deckLeft) / c)));
      return { kind: 'ram', zone: 'player', col };
    }

    // 2. Check Player Side/Rear Rail rim slots
    const railOuter = c * 0.54;
    const railInner = activeTool === 'rail' ? c * 0.42 : c * 0.16;

    // Left rail edge (indices 0..3)
    if (
      x >= this.deckLeft - railOuter &&
      x <= this.deckLeft + railInner &&
      y >= this.playerTop - c * 0.06 &&
      y <= this.playerTop + deckH + c * 0.06
    ) {
      const idx = Math.max(0, Math.min(rows - 1, Math.floor((y - this.playerTop) / c)));
      return { kind: 'rail', zone: 'player', edge: 'left', index: idx };
    }

    // Right rail edge (indices 0..3)
    if (
      x >= this.deckLeft + deckW - railInner &&
      x <= this.deckLeft + deckW + railOuter &&
      y >= this.playerTop - c * 0.06 &&
      y <= this.playerTop + deckH + c * 0.06
    ) {
      const idx = Math.max(0, Math.min(rows - 1, Math.floor((y - this.playerTop) / c)));
      return { kind: 'rail', zone: 'player', edge: 'right', index: idx };
    }

    // Rear rail edge (indices 0..4)
    if (
      y >= this.playerTop + deckH - railInner &&
      y <= this.playerTop + deckH + railOuter &&
      x >= this.deckLeft - c * 0.06 &&
      x <= this.deckLeft + deckW + c * 0.06
    ) {
      const idx = Math.max(0, Math.min(cols - 1, Math.floor((x - this.deckLeft) / c)));
      return { kind: 'rail', zone: 'player', edge: 'rear', index: idx };
    }

    // 3. Check Player Deck cells (row 0 = top/prow, row 3 = bottom/stern)
    if (
      x >= this.deckLeft &&
      x < this.deckLeft + deckW &&
      y >= this.playerTop &&
      y < this.playerTop + deckH
    ) {
      const col = Math.floor((x - this.deckLeft) / c);
      const row = Math.floor((y - this.playerTop) / c);
      return { kind: 'deck', zone: 'player', col, row };
    }

    // 4. Check Enemy Deck cells (row 0 = bottom/prow, row 3 = top/stern)
    if (
      x >= this.deckLeft &&
      x < this.deckLeft + deckW &&
      y >= this.enemyTop &&
      y < this.enemyTop + deckH
    ) {
      const col = Math.floor((x - this.deckLeft) / c);
      const visRow = Math.floor((y - this.enemyTop) / c);
      const row = rows - 1 - visRow;
      return { kind: 'deck', zone: 'enemy', col, row };
    }

    return null;
  }

  render(state: WorkshopRenderState): void {
    this.computeLayout();
    const ctx = this.ctx;
    const cols = DEFAULT_RULES.cols;
    const rows = DEFAULT_RULES.rows;
    const c = this.cell;
    const deckW = cols * c;
    const deckH = rows * c;
    const t = state.time;

    // 1. Living sunlit tropical sea backdrop
    drawSunlitOcean(ctx, this.cssW, this.cssH, t, false);

    // 2. Draw Enemy Raft (top, locked) & Player Raft (bottom, editable)
    this.drawWoodenRaftHull(this.deckLeft, this.enemyTop, deckW, deckH, 1, t);
    this.drawWoodenRaftHull(this.deckLeft, this.playerTop, deckW, deckH, 0, t);

    // Center ocean channel badge (subtle when Ram prow slots are active)
    const midY = this.enemyTop + deckH + this.gapHeight / 2;
    if (state.activeTool !== 'ram') {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 253, 249, 0.86)';
      ctx.strokeStyle = OCEAN_THEME.outline;
      ctx.lineWidth = 1.5;
      const pillW = Math.min(164, deckW * 0.66);
      roundRectPath(ctx, this.cssW / 2 - pillW / 2, midY - 9.5, pillW, 19, 9.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = OCEAN_THEME.outline;
      ctx.font = '800 9.5px "Nunito", "Quicksand", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.channelLabel ?? '▲ COLLISION CHANNEL ▼', this.cssW / 2, midY + 0.5);
      ctx.restore();
    }

    // 3. Highlight open boarding prow lanes on player row 0 (warn red if blocked!)
    const blockedCols = new Set(
      state.playerBuild.deck
        .filter((d) => d.row === 0 && (d.type === 'barricade' || d.type === 'cabin'))
        .map((d) => d.col)
    );
    for (let col = 0; col < cols; col++) {
      if (state.openProwCount === 0) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
        ctx.fillRect(this.deckLeft + col * c + 2, this.playerTop + 2, c - 4, c - 4);
      } else if (!blockedCols.has(col)) {
        // Subtle little boarding arrow hint at the front prow edge
        const cx = this.deckLeft + (col + 0.5) * c;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.beginPath();
        ctx.moveTo(cx, this.playerTop + 3);
        ctx.lineTo(cx - 4, this.playerTop + 9);
        ctx.lineTo(cx + 4, this.playerTop + 9);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 4. Interactive Prow Ram slots (always subtle; highlighted brightly when 'ram' tool active)
    const showRamSlots = state.activeTool === 'ram' || state.activeTool === 'erase';
    for (let col = 0; col < cols; col++) {
      const cx = this.deckLeft + (col + 0.5) * c;
      const py = this.playerTop;
      const hasRam = state.playerBuild.ram?.col === col;
      if (showRamSlots && !hasRam && state.activeTool === 'ram') {
        ctx.save();
        ctx.fillStyle = 'rgba(255, 214, 92, 0.45)';
        ctx.strokeStyle = OCEAN_THEME.outline;
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 1.6;
        roundRectPath(ctx, cx - c * 0.34, py - c * 0.44, c * 0.68, c * 0.38, 6);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // 5. Interactive Side & Rear Rail rim slots (highlighted when 'rail' tool active)
    const railSet = new Set(state.playerBuild.rails.map((r) => `${r.edge}:${r.index}`));
    const highlightRails = state.activeTool === 'rail';
    if (highlightRails) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 240, 175, 0.92)';
      ctx.lineWidth = 4;
      ctx.setLineDash([5, 4]);
      for (let r = 0; r < rows; r++) {
        if (!railSet.has(`left:${r}`)) {
          ctx.beginPath();
          ctx.moveTo(this.deckLeft - 7, this.playerTop + r * c + 6);
          ctx.lineTo(this.deckLeft - 7, this.playerTop + (r + 1) * c - 6);
          ctx.stroke();
        }
        if (!railSet.has(`right:${r}`)) {
          ctx.beginPath();
          ctx.moveTo(this.deckLeft + deckW + 7, this.playerTop + r * c + 6);
          ctx.lineTo(this.deckLeft + deckW + 7, this.playerTop + (r + 1) * c - 6);
          ctx.stroke();
        }
      }
      for (let col = 0; col < cols; col++) {
        if (!railSet.has(`rear:${col}`)) {
          ctx.beginPath();
          ctx.moveTo(this.deckLeft + col * c + 6, this.playerTop + deckH + 7);
          ctx.lineTo(this.deckLeft + (col + 1) * c - 6, this.playerTop + deckH + 7);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Detect if a Ram column is currently telegraphed (player ram selected/hovered, or activeTool === 'ram')
    let ramTelegraphCol: number | null = null;
    if (state.selected?.kind === 'ram') {
      ramTelegraphCol = state.selected.col;
    } else if (state.activeTool === 'ram' && state.hovered?.kind === 'ram' && state.hovered.col !== undefined) {
      ramTelegraphCol = state.hovered.col;
    } else if (state.activeTool === 'ram' && state.playerBuild.ram) {
      ramTelegraphCol = state.playerBuild.ram.col;
    }

    // 6. Draw Enemy Ram, Rails, and Deck Units (team 1, prow at bottom of enemy deck)
    if (state.enemyBuild.ram) {
      drawRamProw(
        ctx,
        this.deckLeft + (state.enemyBuild.ram.col + 0.5) * c,
        this.enemyTop + deckH,
        c,
        1,
        1
      );
    }
    for (const r of state.enemyBuild.rails) {
      this.drawRaftRail(r.edge, r.index, 1);
    }
    for (const item of state.enemyBuild.deck) {
      const inRamLane = ramTelegraphCol !== null && item.col === ramTelegraphCol && item.row <= 1;
      const jitterX = inRamLane ? Math.sin(t * 36) * 1.8 : 0;
      const cx = this.deckLeft + (item.col + 0.5) * c + jitterX;
      const cy = this.enemyTop + (rows - 1 - item.row + 0.5) * c;
      if (item.type === 'cabin') {
        drawCabin(ctx, 1, cx, cy, c * 0.9, 1, t);
      } else if (item.type === 'barricade') {
        drawBarricade(ctx, 1, cx, cy, c * 0.86, 1);
      } else {
        drawSoldierMascot(ctx, item.type, 1, cx, cy, c * 0.86, {
          mood: inRamLane ? 'panic' : 'idle',
          time: t,
          facingY: 1
        });
      }
      if (inRamLane && item.type !== 'barricade' && item.type !== 'cabin') {
        // Cute cartoon sweat drop for threatened rival chibi!
        const dropY = cy - c * 0.34 + ((t * 18) % 6);
        ctx.save();
        ctx.fillStyle = '#7dd3fc';
        ctx.strokeStyle = OCEAN_THEME.outline;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx + c * 0.28, dropY - 4);
        ctx.quadraticCurveTo(cx + c * 0.34, dropY + 2, cx + c * 0.28, dropY + 4);
        ctx.quadraticCurveTo(cx + c * 0.22, dropY + 2, cx + c * 0.28, dropY - 4);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // 7. Draw Player Ram, Rails, and Deck Units (team 0, prow at top of player deck)
    if (state.playerBuild.ram) {
      drawRamProw(
        ctx,
        this.deckLeft + (state.playerBuild.ram.col + 0.5) * c,
        this.playerTop,
        c,
        -1,
        0
      );
    }
    for (const r of state.playerBuild.rails) {
      this.drawRaftRail(r.edge, r.index, 0);
    }
    for (const item of state.playerBuild.deck) {
      const isDraggedSrc =
        state.drag && state.drag.fromCol === item.col && state.drag.fromRow === item.row;
      const cx = this.deckLeft + (item.col + 0.5) * c;
      const cy = this.playerTop + (item.row + 0.5) * c;
      ctx.save();
      if (isDraggedSrc) ctx.globalAlpha = 0.28;
      if (item.type === 'cabin') {
        drawCabin(ctx, 0, cx, cy, c * 0.9, 1, t);
      } else if (item.type === 'barricade') {
        drawBarricade(ctx, 0, cx, cy, c * 0.86, 1);
      } else {
        drawSoldierMascot(ctx, item.type, 0, cx, cy, c * 0.86, {
          mood: 'idle',
          time: t,
          facingY: -1
        });
      }
      ctx.restore();
    }

    // 7b. Context-Sensitive First-Impact Telegraphs!
    // (a) Ram golden impact lane across collision channel
    if (ramTelegraphCol !== null) {
      const laneX = this.deckLeft + (ramTelegraphCol + 0.5) * c;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 214, 70, 0.9)';
      ctx.fillStyle = 'rgba(255, 214, 70, 0.16)';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([6, 4]);
      ctx.lineDashOffset = -t * 28;
      roundRectPath(
        ctx,
        this.deckLeft + ramTelegraphCol * c + 3,
        this.enemyTop + (rows - 2) * c,
        c - 6,
        this.playerTop - (this.enemyTop + (rows - 2) * c),
        8
      );
      ctx.fill();
      ctx.stroke();
      // Arrowhead pointing into rival prow
      ctx.setLineDash([]);
      ctx.fillStyle = '#ffd646';
      ctx.beginPath();
      ctx.moveTo(laneX, this.enemyTop + deckH - 8);
      ctx.lineTo(laneX - 7, this.enemyTop + deckH + 5);
      ctx.lineTo(laneX + 7, this.enemyTop + deckH + 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // (b) Exposed rim wave-chevrons when Rail tool is active (shows unrailed units near deck edges)
    if (state.activeTool === 'rail') {
      const pulse = 0.45 + 0.55 * Math.sin(t * 5.5);
      ctx.save();
      ctx.strokeStyle = `rgba(125, 211, 252, ${0.45 + pulse * 0.45})`;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      for (const item of state.playerBuild.deck) {
        if (item.type === 'cabin' || item.type === 'barricade') continue;
        if (item.col === 0 && !railSet.has(`left:${item.row}`)) {
          const cy = this.playerTop + (item.row + 0.5) * c;
          const x0 = this.deckLeft - 14 - pulse * 2;
          ctx.beginPath();
          ctx.moveTo(x0 + 4, cy - 5);
          ctx.lineTo(x0, cy);
          ctx.lineTo(x0 + 4, cy + 5);
          ctx.stroke();
        }
        if (item.col === cols - 1 && !railSet.has(`right:${item.row}`)) {
          const cy = this.playerTop + (item.row + 0.5) * c;
          const x0 = this.deckLeft + deckW + 14 + pulse * 2;
          ctx.beginPath();
          ctx.moveTo(x0 - 4, cy - 5);
          ctx.lineTo(x0, cy);
          ctx.lineTo(x0 - 4, cy + 5);
          ctx.stroke();
        }
        if (item.row >= rows - 2 && !railSet.has(`rear:${item.col}`)) {
          const cx = this.deckLeft + (item.col + 0.5) * c;
          const y0 = this.playerTop + deckH + 14 + pulse * 2;
          ctx.beginPath();
          ctx.moveTo(cx - 5, y0 - 4);
          ctx.lineTo(cx, y0);
          ctx.lineTo(cx + 5, y0 - 4);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // (c) Ninja vault arc telegraph (when hovering/selecting a Ninja or placing Ninja)
    let ninjaPreview: { col: number; row: number; zone: 'player' | 'enemy' } | null = null;
    if (state.selected?.kind === 'deck') {
      const sel = state.selected;
      const b = sel.zone === 'player' ? state.playerBuild : state.enemyBuild;
      const u = b.deck.find((d) => d.col === sel.col && d.row === sel.row);
      if (u?.type === 'ninja') ninjaPreview = { col: u.col, row: u.row, zone: sel.zone };
    } else if (
      state.activeTool === 'ninja' &&
      state.hovered?.kind === 'deck' &&
      state.hovered.zone === 'player' &&
      state.hovered.col !== undefined &&
      state.hovered.row !== undefined
    ) {
      ninjaPreview = { col: state.hovered.col, row: state.hovered.row, zone: 'player' };
    }
    if (ninjaPreview) {
      const vx = this.deckLeft + (ninjaPreview.col + 0.5) * c;
      const startY =
        ninjaPreview.zone === 'player'
          ? this.playerTop + (ninjaPreview.row + 0.5) * c
          : this.enemyTop + (rows - 1 - ninjaPreview.row + 0.5) * c;
      const vaultDist = COMPONENTS.ninja.vaultDistance ?? 2.35;
      // Landing row on opposing raft when prows are in contact (gap = 0)
      const landingLocalRow = Math.max(0.35, Math.min(rows - 0.95, vaultDist - (ninjaPreview.row + 0.5)));
      const endY =
        ninjaPreview.zone === 'player'
          ? this.enemyTop + (rows - 1 - landingLocalRow + 0.5) * c
          : this.playerTop + (landingLocalRow + 0.5) * c;
      ctx.save();
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.9)';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([5, 4]);
      ctx.lineDashOffset = -t * 24;
      ctx.beginPath();
      ctx.moveTo(vx, startY);
      ctx.quadraticCurveTo(vx + c * 0.45, (startY + endY) * 0.5, vx, endY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(167, 139, 250, 0.25)';
      ctx.beginPath();
      ctx.arc(vx, endY, c * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 8. Hover ghost placement preview (tactile feedback for pointer devices)
    if (state.hovered && state.hovered.zone === 'player' && !state.moveMode && !state.drag) {
      const h = state.hovered;
      ctx.save();
      if (
        h.kind === 'deck' &&
        h.col !== undefined &&
        h.row !== undefined &&
        state.activeTool !== 'erase' &&
        isDeckUnitType(state.activeTool)
      ) {
        const occupied = state.playerBuild.deck.some((d) => d.col === h.col && d.row === h.row);
        if (!occupied) {
          const cx = this.deckLeft + (h.col + 0.5) * c;
          const cy = this.playerTop + (h.row + 0.5) * c;
          ctx.fillStyle = 'rgba(255, 253, 240, 0.28)';
          roundRectPath(ctx, this.deckLeft + h.col * c + 2, this.playerTop + h.row * c + 2, c - 4, c - 4, 8);
          ctx.fill();
          ctx.globalAlpha = 0.55;
          if (state.activeTool === 'cabin') {
            drawCabin(ctx, 0, cx, cy, c * 0.9, 1, t);
          } else if (state.activeTool === 'barricade') {
            drawBarricade(ctx, 0, cx, cy, c * 0.86, 1);
          } else {
            drawSoldierMascot(ctx, state.activeTool, 0, cx, cy, c * 0.86, {
              mood: 'idle',
              time: t,
              facingY: -1
            });
          }
        }
      } else if (h.kind === 'ram' && h.col !== undefined && state.activeTool === 'ram') {
        if (state.playerBuild.ram?.col !== h.col) {
          ctx.globalAlpha = 0.55;
          drawRamProw(ctx, this.deckLeft + (h.col + 0.5) * c, this.playerTop, c, -1, 0);
        }
      } else if (h.kind === 'rail' && h.edge && h.index !== undefined && state.activeTool === 'rail') {
        if (!railSet.has(`${h.edge}:${h.index}`)) {
          ctx.globalAlpha = 0.55;
          this.drawRaftRail(h.edge, h.index, 0);
        }
      } else if (state.activeTool === 'erase' && h.kind === 'deck' && h.col !== undefined && h.row !== undefined) {
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
        ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
        ctx.lineWidth = 2.4;
        roundRectPath(ctx, this.deckLeft + h.col * c + 2, this.playerTop + h.row * c + 2, c - 4, c - 4, 8);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // 8b. Drag-and-Swap floating ghost + target tile highlight
    if (state.drag) {
      const rect = this.canvas.getBoundingClientRect();
      const gx = state.drag.clientX - rect.left;
      const gy = state.drag.clientY - rect.top;
      ctx.save();
      if (state.drag.targetCol !== undefined && state.drag.targetRow !== undefined) {
        const isSwap = state.playerBuild.deck.some(
          (d) =>
            d.col === state.drag!.targetCol &&
            d.row === state.drag!.targetRow &&
            !(d.col === state.drag!.fromCol && d.row === state.drag!.fromRow)
        );
        ctx.fillStyle = isSwap ? 'rgba(251, 191, 36, 0.34)' : 'rgba(52, 211, 153, 0.32)';
        ctx.strokeStyle = isSwap ? '#f59e0b' : '#10b981';
        ctx.lineWidth = 2.5;
        roundRectPath(
          ctx,
          this.deckLeft + state.drag.targetCol * c + 2,
          this.playerTop + state.drag.targetRow * c + 2,
          c - 4,
          c - 4,
          8
        );
        ctx.fill();
        ctx.stroke();
      }
      // Soft lifted shadow + floating piece
      ctx.fillStyle = 'rgba(30, 20, 14, 0.25)';
      ctx.beginPath();
      ctx.ellipse(gx, gy + c * 0.24, c * 0.3, c * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      if (state.drag.type === 'cabin') {
        drawCabin(ctx, 0, gx, gy - 6, c * 0.98, 1, t);
      } else if (state.drag.type === 'barricade') {
        drawBarricade(ctx, 0, gx, gy - 6, c * 0.94, 1);
      } else {
        drawSoldierMascot(ctx, state.drag.type, 0, gx, gy - 6, c * 0.94, {
          mood: 'attack',
          time: t,
          facingY: -1
        });
      }
      ctx.restore();
    }

    // 9. Pulsing selection ring + ranged unit reach & knockback push preview
    if (state.selected) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 6.5);
      ctx.save();
      ctx.strokeStyle = state.moveMode ? '#34d399' : OCEAN_THEME.gold;
      ctx.lineWidth = 2.8 + pulse * 1.1;
      if (state.selected.kind === 'deck') {
        const selCol = state.selected.col;
        const selRow = state.selected.row;
        const sx = this.deckLeft + selCol * c + 2;
        const sy =
          state.selected.zone === 'player'
            ? this.playerTop + selRow * c + 2
            : this.enemyTop + (rows - 1 - selRow) * c + 2;

        // Subtle range preview ring + directional knockback push arrow for ranged units
        const build = state.selected.zone === 'player' ? state.playerBuild : state.enemyBuild;
        const unit = build.deck.find((d) => d.col === selCol && d.row === selRow);
        if (unit && COMPONENTS[unit.type].category === 'ranged') {
          const rangeR = COMPONENTS[unit.type].range * c;
          const cx = sx + (c - 4) / 2;
          const cy = sy + (c - 4) / 2;
          ctx.save();
          ctx.strokeStyle =
            state.selected.zone === 'player' ? 'rgba(78, 163, 248, 0.52)' : 'rgba(255, 108, 124, 0.52)';
          ctx.fillStyle =
            state.selected.zone === 'player' ? 'rgba(78, 163, 248, 0.08)' : 'rgba(255, 108, 124, 0.08)';
          ctx.lineWidth = 1.8;
          ctx.setLineDash([6, 5]);
          ctx.beginPath();
          ctx.arc(cx, cy, rangeR, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Directional knockback push arrow for Cannon & Bomber
          if (unit.type === 'cannon' || unit.type === 'bomber') {
            const dir = state.selected.zone === 'player' ? -1 : 1;
            const arrowY = state.selected.zone === 'player' ? this.enemyTop + deckH * 0.55 : this.playerTop + deckH * 0.45;
            ctx.setLineDash([]);
            ctx.strokeStyle = unit.type === 'cannon' ? 'rgba(249, 115, 22, 0.85)' : 'rgba(251, 146, 60, 0.85)';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(cx, arrowY);
            ctx.lineTo(cx, arrowY + dir * c * 0.72);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx, arrowY + dir * c * 0.82);
            ctx.lineTo(cx - 5, arrowY + dir * c * 0.62);
            ctx.lineTo(cx + 5, arrowY + dir * c * 0.62);
            ctx.closePath();
            ctx.fillStyle = ctx.strokeStyle;
            ctx.fill();
          }
          ctx.restore();
        }

        roundRectPath(ctx, sx, sy, c - 4, c - 4, 8);
        ctx.stroke();
      } else if (state.selected.kind === 'ram') {
        const rx = this.deckLeft + state.selected.col * c + 2;
        roundRectPath(ctx, rx, this.playerTop - c * 0.48, c - 4, c * 0.52, 8);
        ctx.stroke();
      } else if (state.selected.kind === 'rail') {
        const seg = this.railCoords(state.selected.edge, state.selected.index, 0);
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private railCoords(edge: RailEdge, index: number, team: 0 | 1): { x1: number; y1: number; x2: number; y2: number } {
    const cols = DEFAULT_RULES.cols;
    const rows = DEFAULT_RULES.rows;
    const c = this.cell;
    const deckW = cols * c;
    const deckH = rows * c;
    const top = team === 0 ? this.playerTop : this.enemyTop;
    const offset = 5;

    if (edge === 'left') {
      const yA = team === 0 ? top + index * c : top + (rows - 1 - index) * c;
      return { x1: this.deckLeft - offset, y1: yA + 4, x2: this.deckLeft - offset, y2: yA + c - 4 };
    }
    if (edge === 'right') {
      const yA = team === 0 ? top + index * c : top + (rows - 1 - index) * c;
      return {
        x1: this.deckLeft + deckW + offset,
        y1: yA + 4,
        x2: this.deckLeft + deckW + offset,
        y2: yA + c - 4
      };
    }
    const yRear = team === 0 ? top + deckH + offset : top - offset;
    const xA = this.deckLeft + index * c;
    return { x1: xA + 4, y1: yRear, x2: xA + c - 4, y2: yRear };
  }

  private drawRaftRail(edge: RailEdge, index: number, team: 0 | 1): void {
    const seg = this.railCoords(edge, index, team);
    drawRailSegment(this.ctx, seg.x1, seg.y1, seg.x2, seg.y2, Math.max(5, this.cell * 0.14), team);
  }

  private drawWoodenRaftHull(
    x: number,
    y: number,
    _w: number,
    _h: number,
    team: 0 | 1,
    time: number
  ): void {
    drawTactileRaftHull(this.ctx, {
      x,
      y,
      cols: DEFAULT_RULES.cols,
      rows: DEFAULT_RULES.rows,
      cell: this.cell,
      team,
      time,
      compact: false
    });
  }
}
