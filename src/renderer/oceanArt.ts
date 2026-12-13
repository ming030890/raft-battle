import { OCEAN_THEME } from '../config/themes.ts';
import type { Team } from '../engine/types.ts';
import { roundRectPath } from './mascots.ts';

export interface RaftHullOptions {
  x: number;
  y: number;
  cols: number;
  rows: number;
  cell: number;
  team: Team;
  time: number;
  vy?: number;
  compact?: boolean;
}

/**
 * Renders the sunlit tropical ocean backdrop with subtle caustics,
 * deep-water fish silhouettes, wave crests, and twinkling sunlight glints.
 * Pure 2D path primitives (no shadowBlur) for crisp 60fps mobile performance.
 */
export function drawSunlitOcean(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  compact = false
): void {
  // 1. Base tropical sea gradient
  const sea = ctx.createLinearGradient(0, 0, 0, h);
  sea.addColorStop(0, '#8ce2f5');
  sea.addColorStop(0.35, OCEAN_THEME.seaTop);
  sea.addColorStop(0.7, OCEAN_THEME.seaMid);
  sea.addColorStop(1, OCEAN_THEME.seaDeep);
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, w, h);

  // 2. Soft sunlit surface sheen near upper-center
  const sunGlow = ctx.createRadialGradient(w * 0.5, h * 0.16, 10, w * 0.5, h * 0.25, Math.max(w, h) * 0.72);
  sunGlow.addColorStop(0, 'rgba(255, 255, 240, 0.22)');
  sunGlow.addColorStop(0.55, 'rgba(180, 248, 255, 0.06)');
  sunGlow.addColorStop(1, 'rgba(20, 95, 130, 0.08)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, w, h);

  ctx.save();

  // 3. Subtle underwater caustic light ribbons
  const bandCount = compact ? 3 : 6;
  ctx.fillStyle = 'rgba(225, 252, 255, 0.085)';
  for (let i = 0; i < bandCount; i++) {
    const baseY = ((i + 0.5) / bandCount) * h + Math.sin(time * 0.75 + i * 1.7) * 14;
    const waveAmp = compact ? 5 : 9;
    const bandH = compact ? 10 : 18 + (i % 2) * 8;
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    for (let x = 0; x <= w + 40; x += 40) {
      const yy = baseY + Math.sin(x * 0.018 + time * 1.1 + i * 2.1) * waveAmp;
      ctx.lineTo(x, yy);
    }
    for (let x = w + 40; x >= 0; x -= 40) {
      const yy = baseY + bandH + Math.cos(x * 0.016 - time * 0.9 + i) * (waveAmp * 0.7);
      ctx.lineTo(x, yy);
    }
    ctx.closePath();
    ctx.fill();
  }

  // 4. Tiny distant fish silhouettes swimming deep beneath the surface
  if (!compact) {
    ctx.fillStyle = 'rgba(16, 86, 118, 0.13)';
    for (let i = 0; i < 4; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const speed = 12 + i * 4;
      const span = w + 90;
      const rawX = (i * 137 + time * speed * dir) % span;
      const fx = rawX < 0 ? rawX + span - 45 : rawX - 45;
      const fy = h * (0.14 + i * 0.23) + Math.sin(time * 1.4 + i * 2.3) * 10;
      const flen = 9 + (i % 2) * 4;
      const wag = Math.sin(time * 6 + i * 3) * 2.2;

      ctx.save();
      ctx.translate(fx, fy);
      ctx.scale(dir, 1);
      ctx.beginPath();
      ctx.ellipse(0, 0, flen * 0.6, flen * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-flen * 0.5, 0);
      ctx.lineTo(-flen * 0.95, -flen * 0.28 + wag * 0.35);
      ctx.lineTo(-flen * 0.95, flen * 0.28 + wag * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // 5. Layered animated wave crests (double-arc ocean ripples)
  const waveCount = compact ? 8 : 16;
  ctx.lineCap = 'round';
  for (let i = 0; i < waveCount; i++) {
    const wy = (i * (h / waveCount) + 18) % h;
    const dir = i % 2 === 0 ? 1 : -0.72;
    const span = w + 90;
    const rawX = (i * 113 + time * 18 * dir) % span;
    const wx = (rawX < 0 ? rawX + span : rawX) - 45;
    const len = compact ? 16 : 20 + (i % 3) * 7;
    const alpha = 0.22 + (i % 3) * 0.08;

    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
    ctx.lineWidth = compact ? 1.6 : 2.1;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(wx + len * 0.5, wy - 4, wx + len, wy);
    ctx.stroke();

    // Secondary trailing ripple
    if (!compact && i % 2 === 0) {
      ctx.strokeStyle = `rgba(215, 250, 255, ${(alpha * 0.65).toFixed(2)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(wx + len * 0.2, wy + 5);
      ctx.quadraticCurveTo(wx + len * 0.55, wy + 2.5, wx + len * 0.85, wy + 5);
      ctx.stroke();
    }
  }

  // 6. Twinkling 4-point sunlight glints
  const glintCount = compact ? 5 : 12;
  for (let i = 0; i < glintCount; i++) {
    const pulse = Math.sin(time * 2.8 + i * 1.9);
    if (pulse <= 0.15) continue;
    const gx = ((i * 89 + 31) % Math.max(1, w - 20)) + 10;
    const gy = ((i * 127 + 47) % Math.max(1, h - 20)) + 10;
    const r = (compact ? 2.2 : 3.2) * pulse;
    ctx.fillStyle = `rgba(255, 255, 245, ${(pulse * 0.72).toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(gx, gy - r * 1.3);
    ctx.lineTo(gx + r * 0.35, gy - r * 0.35);
    ctx.lineTo(gx + r * 1.3, gy);
    ctx.lineTo(gx + r * 0.35, gy + r * 0.35);
    ctx.lineTo(gx, gy + r * 1.3);
    ctx.lineTo(gx - r * 0.35, gy + r * 0.35);
    ctx.lineTo(gx - r * 1.3, gy);
    ctx.lineTo(gx - r * 0.35, gy - r * 0.35);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Renders a tactile 2.5D wooden raft hull with log end-caps, bottom hull depth lip,
 * subtle wood grain planks, corner nail dots, team prow bumper, and woven rope lashings.
 */
export function drawTactileRaftHull(ctx: CanvasRenderingContext2D, opts: RaftHullOptions): void {
  const { x, y, cols, rows, cell, team, time, vy = 0, compact = false } = opts;
  const w = cols * cell;
  const h = rows * cell;
  const lipH = compact ? Math.max(3, cell * 0.1) : Math.max(5, cell * 0.14);

  ctx.save();

  // 1. Dynamic wake foam & expanding V-wake when raft is moving
  if (!compact && Math.abs(vy) > 0.08) {
    const trailingBottom = vy < 0;
    const wakeBaseY = trailingBottom ? y + h + lipH + 4 : y - 8;
    const dir = trailingBottom ? 1 : -1;

    // Two layers of trailing foam bubbles
    for (let layer = 0; layer < 2; layer++) {
      const dist = layer * cell * 0.36;
      const alpha = layer === 0 ? 0.48 : 0.25;
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      for (let i = 0; i < 5; i++) {
        const bx = x + (i + 0.5) * (w / 5) + Math.sin(time * 7 + i + layer) * 2.5;
        const by = wakeBaseY + dir * (dist + Math.sin(time * 9 + i * 1.4) * 2);
        const rx = cell * (0.28 - layer * 0.06);
        const ry = cell * (0.11 - layer * 0.02);
        ctx.beginPath();
        ctx.ellipse(bx, by, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Crisp side V-wake lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    const wakeLen = cell * 0.85;
    ctx.beginPath();
    ctx.moveTo(x - 4, wakeBaseY);
    ctx.lineTo(x - 16, wakeBaseY + dir * wakeLen);
    ctx.moveTo(x + w + 4, wakeBaseY);
    ctx.lineTo(x + w + 16, wakeBaseY + dir * wakeLen);
    ctx.stroke();
  }

  // 2. Animated water foam halo hugging the raft
  const foamPulse = Math.sin(time * 3.4 + team * 2.1);
  const foamPad = (compact ? 4 : 7) + foamPulse * (compact ? 0.8 : 1.6);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  roundRectPath(ctx, x - foamPad, y - foamPad * 0.85, w + foamPad * 2, h + lipH + foamPad * 1.85, compact ? 10 : 16);
  ctx.fill();

  // Inner bright foam ring
  if (!compact) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1.6;
    roundRectPath(ctx, x - foamPad * 0.55, y - foamPad * 0.5, w + foamPad * 1.1, h + lipH + foamPad * 1.05, 14);
    ctx.stroke();
  }

  // 3. Submerged deep-water shadow
  ctx.fillStyle = 'rgba(14, 64, 92, 0.32)';
  roundRectPath(ctx, x - 3, y + lipH + 4, w + 6, h + 5, compact ? 9 : 13);
  ctx.fill();

  // 4. Protruding wooden log end-caps along left & right edges
  if (!compact) {
    const logR = Math.max(3.5, cell * 0.14);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = OCEAN_THEME.outline;
    for (let r = 0; r < rows; r++) {
      const ly = y + (r + 0.5) * cell;
      for (const side of [-1, 1]) {
        const lx = side < 0 ? x - 6 : x + w + 6;
        ctx.fillStyle = '#b47a44';
        ctx.beginPath();
        ctx.ellipse(lx, ly + 1.5, logR * 0.85, logR, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Lighter inner cut-wood face
        ctx.fillStyle = '#e5b880';
        ctx.beginPath();
        ctx.ellipse(lx + side * 0.8, ly + 0.5, logR * 0.48, logR * 0.58, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 5. 2.5D Raft Hull Thickness Lip (dark wet timber underside)
  ctx.fillStyle = '#8c5a30';
  ctx.strokeStyle = OCEAN_THEME.outline;
  ctx.lineWidth = compact ? 1.8 : 2.6;
  roundRectPath(ctx, x - 4, y - 2, w + 8, h + 6 + lipH, compact ? 9 : 12);
  ctx.fill();
  ctx.stroke();

  // Wet waterline sheen along bottom lip
  if (!compact) {
    ctx.fillStyle = 'rgba(130, 225, 250, 0.25)';
    roundRectPath(ctx, x - 1, y + h + lipH - 1, w + 2, 3, 2);
    ctx.fill();
  }

  // 6. Main wooden log outer frame
  ctx.fillStyle = OCEAN_THEME.woodLog;
  ctx.strokeStyle = OCEAN_THEME.outline;
  ctx.lineWidth = compact ? 1.8 : 2.6;
  roundRectPath(ctx, x - 4, y - 4, w + 8, h + 8, compact ? 9 : 12);
  ctx.fill();
  ctx.stroke();

  // 7. Deck planks with warm shading, subtle wood grain, and corner nail dots
  ctx.save();
  roundRectPath(ctx, x, y, w, h, compact ? 5 : 7);
  ctx.clip();

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const tx = x + col * cell;
      const ty = y + r * cell;
      const even = (r + col) % 2 === 0;
      ctx.fillStyle = even ? OCEAN_THEME.woodDeckA : OCEAN_THEME.woodDeckB;
      ctx.fillRect(tx, ty, cell, cell);

      // Subtle top plank highlight & bottom bevel
      if (!compact) {
        ctx.fillStyle = 'rgba(255, 248, 228, 0.22)';
        ctx.fillRect(tx + 1, ty + 1, cell - 2, 2.2);
        ctx.fillStyle = 'rgba(122, 74, 34, 0.12)';
        ctx.fillRect(tx + 1, ty + cell - 2.2, cell - 2, 2.2);

        // Deterministic subtle wood-grain lines
        const seed = r * 7 + col * 13;
        const g1 = 0.28 + ((seed % 5) * 0.05);
        const g2 = 0.64 + (((seed + 2) % 4) * 0.04);
        ctx.strokeStyle = 'rgba(132, 84, 42, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(tx + 4, ty + cell * g1);
        ctx.quadraticCurveTo(tx + cell * 0.5, ty + cell * g1 + (even ? 1.5 : -1.5), tx + cell - 4, ty + cell * g1);
        ctx.moveTo(tx + 5, ty + cell * g2);
        ctx.quadraticCurveTo(tx + cell * 0.5, ty + cell * g2 + (even ? -1.5 : 1.5), tx + cell - 5, ty + cell * g2);
        ctx.stroke();

        // Tiny timber nail dots
        ctx.fillStyle = 'rgba(92, 58, 34, 0.34)';
        const nOff = Math.max(3.5, cell * 0.12);
        ctx.beginPath();
        ctx.arc(tx + nOff, ty + nOff, 1.25, 0, Math.PI * 2);
        ctx.arc(tx + cell - nOff, ty + cell - nOff, 1.25, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Crisp plank seam grid
  ctx.strokeStyle = 'rgba(105, 66, 34, 0.34)';
  ctx.lineWidth = compact ? 1 : 1.25;
  for (let col = 1; col < cols; col++) {
    ctx.beginPath();
    ctx.moveTo(x + col * cell, y);
    ctx.lineTo(x + col * cell, y + h);
    ctx.stroke();
  }
  for (let r = 1; r < rows; r++) {
    ctx.beginPath();
    ctx.moveTo(x, y + r * cell);
    ctx.lineTo(x + w, y + r * cell);
    ctx.stroke();
  }

  ctx.restore();

  // 8. Team-colored prow bumper trim with glossy highlight
  const prowPixelY = team === 0 ? y - 3 : y + h - 3;
  ctx.fillStyle = team === 0 ? OCEAN_THEME.teamBlue : OCEAN_THEME.teamRed;
  ctx.strokeStyle = OCEAN_THEME.outline;
  ctx.lineWidth = compact ? 1.2 : 1.6;
  roundRectPath(ctx, x + 2, prowPixelY, w - 4, compact ? 5 : 6.5, 3);
  ctx.fill();
  ctx.stroke();

  if (!compact) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    roundRectPath(ctx, x + 5, prowPixelY + 1.2, w - 10, 2, 1);
    ctx.fill();
  }

  // 9. Woven rope corner lashings
  if (!compact) {
    for (const [kx, ky] of [
      [x + 3.5, y + 3.5],
      [x + w - 3.5, y + 3.5],
      [x + 3.5, y + h - 3.5],
      [x + w - 3.5, y + h - 3.5]
    ]) {
      ctx.fillStyle = OCEAN_THEME.rope;
      ctx.strokeStyle = OCEAN_THEME.outline;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(kx, ky, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cross-lashing groove
      ctx.strokeStyle = 'rgba(130, 88, 44, 0.55)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(kx - 2.3, ky - 2.3);
      ctx.lineTo(kx + 2.3, ky + 2.3);
      ctx.moveTo(kx + 2.3, ky - 2.3);
      ctx.lineTo(kx - 2.3, ky + 2.3);
      ctx.stroke();
    }
  }

  ctx.restore();
}
