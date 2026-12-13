import { DEFAULT_RULES } from '../config/rules.ts';
import { OCEAN_THEME } from '../config/themes.ts';
import type { RaftBuild, RailEdge, ToolType } from '../engine/types.ts';
import {
  drawBarricade,
  drawCabin,
  drawRailSegment,
  drawRamProw,
  drawSoldierMascot,
  roundRectPath
} from './mascots.ts';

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

export interface WorkshopRenderState {
  playerBuild: RaftBuild;
  enemyBuild: RaftBuild;
  activeTool: ToolType;
  selected: WorkshopSelection;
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

    // 1. Bright sunlit tropical sea backdrop
    const sea = ctx.createLinearGradient(0, 0, 0, this.cssH);
    sea.addColorStop(0, OCEAN_THEME.seaTop);
    sea.addColorStop(0.5, OCEAN_THEME.seaMid);
    sea.addColorStop(1, OCEAN_THEME.seaDeep);
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, this.cssW, this.cssH);

    // Gentle animated wave crests
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 10; i++) {
      const wy = ((i * 53 + 22) % this.cssH);
      const wx = ((i * 97 + t * 14 * (i % 2 === 0 ? 1 : -0.7)) % (this.cssW + 60)) - 30;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.quadraticCurveTo(wx + 12, wy - 4, wx + 24, wy);
      ctx.stroke();
    }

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
      const cx = this.deckLeft + (item.col + 0.5) * c;
      const cy = this.enemyTop + (rows - 1 - item.row + 0.5) * c;
      if (item.type === 'cabin') {
        drawCabin(ctx, 1, cx, cy, c * 0.9, 1, t);
      } else if (item.type === 'barricade') {
        drawBarricade(ctx, 1, cx, cy, c * 0.86, 1);
      } else {
        drawSoldierMascot(ctx, item.type, 1, cx, cy, c * 0.86, {
          mood: 'idle',
          time: t,
          facingY: 1
        });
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
      const cx = this.deckLeft + (item.col + 0.5) * c;
      const cy = this.playerTop + (item.row + 0.5) * c;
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
    }

    // 8. Selection ring
    if (state.selected) {
      ctx.save();
      ctx.strokeStyle = state.moveMode ? '#34d399' : OCEAN_THEME.gold;
      ctx.lineWidth = 3;
      if (state.selected.kind === 'deck') {
        const sx = this.deckLeft + state.selected.col * c + 2;
        const sy =
          state.selected.zone === 'player'
            ? this.playerTop + state.selected.row * c + 2
            : this.enemyTop + (rows - 1 - state.selected.row) * c + 2;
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
    w: number,
    h: number,
    team: 0 | 1,
    time: number
  ): void {
    const ctx = this.ctx;
    const cols = DEFAULT_RULES.cols;
    const rows = DEFAULT_RULES.rows;
    const c = this.cell;

    // Animated white foam rim around raft in the water
    const foamPad = 7 + Math.sin(time * 3.1 + team * 2) * 1.5;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    roundRectPath(ctx, x - foamPad, y - foamPad, w + foamPad * 2, h + foamPad * 2, 16);
    ctx.fill();

    // Water drop shadow
    ctx.fillStyle = 'rgba(20, 74, 102, 0.28)';
    roundRectPath(ctx, x - 3, y + 4, w + 6, h + 4, 12);
    ctx.fill();

    // Wooden log base
    ctx.fillStyle = OCEAN_THEME.woodLog;
    ctx.strokeStyle = OCEAN_THEME.outline;
    ctx.lineWidth = 2.4;
    roundRectPath(ctx, x - 4, y - 4, w + 8, h + 8, 12);
    ctx.fill();
    ctx.stroke();

    // Alternating deck tiles
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        ctx.fillStyle = (r + col) % 2 === 0 ? OCEAN_THEME.woodDeckA : OCEAN_THEME.woodDeckB;
        ctx.fillRect(x + col * c, y + r * c, c, c);
      }
    }

    // Crisp wood plank grid lines
    ctx.strokeStyle = 'rgba(110, 72, 38, 0.35)';
    ctx.lineWidth = 1.2;
    for (let col = 1; col < cols; col++) {
      ctx.beginPath();
      ctx.moveTo(x + col * c, y);
      ctx.lineTo(x + col * c, y + h);
      ctx.stroke();
    }
    for (let r = 1; r < rows; r++) {
      ctx.beginPath();
      ctx.moveTo(x, y + r * c);
      ctx.lineTo(x + w, y + r * c);
      ctx.stroke();
    }

    // Team-coloured prow bumper trim so prow vs stern is unmistakable
    const prowY = team === 0 ? y - 3 : y + h - 3;
    ctx.fillStyle = team === 0 ? OCEAN_THEME.teamBlue : OCEAN_THEME.teamRed;
    roundRectPath(ctx, x + 2, prowY, w - 4, 6, 3);
    ctx.fill();

    // Corner rope lashing knots
    ctx.fillStyle = OCEAN_THEME.rope;
    ctx.strokeStyle = OCEAN_THEME.outline;
    ctx.lineWidth = 1.4;
    for (const [kx, ky] of [
      [x + 4, y + 4],
      [x + w - 4, y + 4],
      [x + 4, y + h - 4],
      [x + w - 4, y + h - 4]
    ]) {
      ctx.beginPath();
      ctx.arc(kx, ky, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
}
