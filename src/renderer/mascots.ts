import { OCEAN_THEME } from '../config/themes.ts';
import type { ComponentType, RailEdge, SoldierType, Team } from '../engine/types.ts';

export type MascotMood = 'idle' | 'attack' | 'panic' | 'block' | 'ko';

export interface MascotDrawOpts {
  mood?: MascotMood;
  time?: number;
  hpRatio?: number;
  facingY?: number;
  charging?: boolean;
  hitFlash?: number;
  showHpBar?: boolean;
}

const OUTLINE = OCEAN_THEME.outline;

function teamMain(team: Team): string {
  return team === 0 ? OCEAN_THEME.teamBlue : OCEAN_THEME.teamRed;
}

function teamDark(team: Team): string {
  return team === 0 ? OCEAN_THEME.teamBlueDark : OCEAN_THEME.teamRedDark;
}

function teamLight(team: Team): string {
  return team === 0 ? '#a8d6ff' : '#ffbbc3';
}

export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawFace(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  s: number,
  mood: MascotMood
): void {
  const eyeX = s * 0.155;
  const eyeY = cy - s * 0.02;

  // Soft rosy cheeks
  ctx.fillStyle = OCEAN_THEME.blush;
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  ctx.ellipse(cx - eyeX * 1.38, eyeY + s * 0.085, s * 0.075, s * 0.045, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + eyeX * 1.38, eyeY + s * 0.085, s * 0.075, s * 0.045, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.strokeStyle = OUTLINE;
  ctx.fillStyle = OUTLINE;
  ctx.lineWidth = Math.max(1.4, s * 0.055);
  ctx.lineCap = 'round';

  if (mood === 'panic') {
    // Expressive > < flying/tumbling eyes + open 'o' mouth!
    ctx.beginPath();
    ctx.moveTo(cx - eyeX - s * 0.05, eyeY - s * 0.05);
    ctx.lineTo(cx - eyeX + s * 0.03, eyeY);
    ctx.lineTo(cx - eyeX - s * 0.05, eyeY + s * 0.05);
    ctx.moveTo(cx + eyeX + s * 0.05, eyeY - s * 0.05);
    ctx.lineTo(cx + eyeX - s * 0.03, eyeY);
    ctx.lineTo(cx + eyeX + s * 0.05, eyeY + s * 0.05);
    ctx.stroke();

    ctx.fillStyle = '#ff6b7d';
    ctx.beginPath();
    ctx.ellipse(cx, eyeY + s * 0.11, s * 0.055, s * 0.07, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (mood === 'ko') {
    // X X eyes
    const d = s * 0.048;
    ctx.beginPath();
    ctx.moveTo(cx - eyeX - d, eyeY - d);
    ctx.lineTo(cx - eyeX + d, eyeY + d);
    ctx.moveTo(cx - eyeX + d, eyeY - d);
    ctx.lineTo(cx - eyeX - d, eyeY + d);
    ctx.moveTo(cx + eyeX - d, eyeY - d);
    ctx.lineTo(cx + eyeX + d, eyeY + d);
    ctx.moveTo(cx + eyeX + d, eyeY - d);
    ctx.lineTo(cx + eyeX - d, eyeY + d);
    ctx.stroke();
    return;
  }

  // Cute glossy dot eyes
  const r = s * 0.055;
  ctx.beginPath();
  ctx.arc(cx - eyeX, eyeY, r, 0, Math.PI * 2);
  ctx.arc(cx + eyeX, eyeY, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx - eyeX - r * 0.3, eyeY - r * 0.3, r * 0.36, 0, Math.PI * 2);
  ctx.arc(cx + eyeX - r * 0.3, eyeY - r * 0.3, r * 0.36, 0, Math.PI * 2);
  ctx.fill();

  // Tiny expressive mouth
  ctx.beginPath();
  if (mood === 'attack') {
    ctx.fillStyle = '#ff6b7d';
    ctx.arc(cx, eyeY + s * 0.095, s * 0.048, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (mood === 'block') {
    ctx.moveTo(cx - s * 0.05, eyeY + s * 0.095);
    ctx.lineTo(cx + s * 0.05, eyeY + s * 0.095);
    ctx.stroke();
  } else {
    ctx.arc(cx, eyeY + s * 0.075, s * 0.055, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
}

function drawMiniHpBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  ratio: number,
  team: Team
): void {
  const clamped = Math.max(0, Math.min(1, ratio));
  ctx.save();
  roundRectPath(ctx, x - w / 2, y, w, h, h * 0.5);
  ctx.fillStyle = 'rgba(42, 30, 26, 0.72)';
  ctx.fill();
  if (clamped > 0) {
    roundRectPath(ctx, x - w / 2 + 1, y + 1, Math.max(2, (w - 2) * clamped), h - 2, h * 0.4);
    ctx.fillStyle = clamped < 0.3 ? '#ff5b69' : team === 0 ? '#55d2ff' : '#ff7b89';
    ctx.fill();
  }
  ctx.restore();
}

export function drawSoldierMascot(
  ctx: CanvasRenderingContext2D,
  type: SoldierType,
  team: Team,
  x: number,
  y: number,
  size: number,
  opts: MascotDrawOpts = {}
): void {
  const mood = opts.mood ?? 'idle';
  const t = opts.time ?? 0;
  const hitFlash = opts.hitFlash ?? 0;
  const dir = opts.facingY !== undefined ? (opts.facingY < 0 ? -1 : 1) : team === 0 ? -1 : 1;
  const bob = mood === 'panic' ? Math.sin(t * 24) * size * 0.05 : Math.sin(t * 5.2 + x * 0.07) * size * 0.03;

  ctx.save();
  ctx.translate(x, y + bob);

  // Soft ground contact shadow
  ctx.fillStyle = 'rgba(45, 32, 24, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, size * 0.36, size * 0.34, size * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();

  const main = teamMain(team);
  const dark = teamDark(team);
  const light = teamLight(team);
  const lw = Math.max(1.8, size * 0.055);
  ctx.lineWidth = lw;
  ctx.strokeStyle = OUTLINE;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Golden speed aura when Knight charges
  if (opts.charging) {
    ctx.save();
    ctx.strokeStyle = OCEAN_THEME.gold;
    ctx.lineWidth = lw * 1.4;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // White kawaii sticker silhouette halo
  ctx.save();
  ctx.fillStyle = OCEAN_THEME.stickerWhite;
  ctx.beginPath();
  ctx.ellipse(0, 0.02 * size, size * 0.42, size * 0.39, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (type === 'cannon') {
    // Dumpling Cannon: wooden carriage + plump cannonball crew hat + brass barrel
    ctx.fillStyle = OCEAN_THEME.woodDark;
    roundRectPath(ctx, -size * 0.34, size * 0.05, size * 0.68, size * 0.28, size * 0.09);
    ctx.fill();
    ctx.stroke();

    // Cute side wheels
    ctx.fillStyle = '#73503c';
    ctx.beginPath();
    ctx.arc(-size * 0.27, size * 0.25, size * 0.1, 0, Math.PI * 2);
    ctx.arc(size * 0.27, size * 0.25, size * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Plump iron/plum barrel pointing toward enemy
    ctx.save();
    ctx.fillStyle = OCEAN_THEME.cannonPlum;
    roundRectPath(ctx, -size * 0.2, dir < 0 ? -size * 0.44 : -size * 0.02, size * 0.4, size * 0.46, size * 0.15);
    ctx.fill();
    ctx.stroke();

    // Gold barrel band
    ctx.fillStyle = OCEAN_THEME.gold;
    roundRectPath(ctx, -size * 0.22, dir < 0 ? -size * 0.34 : size * 0.22, size * 0.44, size * 0.11, size * 0.04);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Adorable chibi gunner mochi head peeking behind barrel
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.ellipse(0, dir < 0 ? size * 0.12 : -size * 0.12, size * 0.28, size * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff5e8';
    ctx.beginPath();
    ctx.ellipse(0, (dir < 0 ? size * 0.12 : -size * 0.12) + size * 0.02, size * 0.22, size * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
    drawFace(ctx, 0, (dir < 0 ? size * 0.12 : -size * 0.12) + size * 0.02, size * 0.72, mood);
  } else {
    // Chibi mochi body
    const bodyW = type === 'shield' ? size * 0.39 : type === 'knight' ? size * 0.36 : size * 0.33;
    const bodyH = type === 'shield' ? size * 0.34 : size * 0.31;

    // Knight wooden rocking pony base
    if (type === 'knight') {
      ctx.fillStyle = '#f2d0a7';
      ctx.beginPath();
      ctx.ellipse(0, size * 0.18, size * 0.37, size * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Cute pony ears
      ctx.fillStyle = '#d99f6c';
      ctx.beginPath();
      ctx.ellipse(-size * 0.16, size * 0.02, size * 0.07, size * 0.1, -0.3, 0, Math.PI * 2);
      ctx.ellipse(size * 0.16, size * 0.02, size * 0.07, size * 0.1, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Tunic / plush body
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.ellipse(0, size * 0.04, bodyW, bodyH, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner cream face
    ctx.fillStyle = '#fff5e8';
    ctx.beginPath();
    ctx.ellipse(0, size * 0.02, bodyW * 0.78, bodyH * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    // Role headgear & cute toy weapons
    if (type === 'swordsman') {
      // Headband + cute shiny toy sword
      ctx.fillStyle = dark;
      roundRectPath(ctx, -size * 0.3, -size * 0.28, size * 0.6, size * 0.14, size * 0.06);
      ctx.fill();
      ctx.stroke();

      // Toy sword raised to side
      const swing = mood === 'attack' ? (dir < 0 ? -0.55 : 0.55) : 0;
      ctx.save();
      ctx.translate(size * 0.31, -size * 0.02);
      ctx.rotate(0.28 + swing);
      ctx.fillStyle = OCEAN_THEME.steelLight;
      roundRectPath(ctx, -size * 0.065, -size * 0.38, size * 0.13, size * 0.36, size * 0.06);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = OCEAN_THEME.gold;
      roundRectPath(ctx, -size * 0.12, -size * 0.05, size * 0.24, size * 0.08, size * 0.03);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (type === 'shield') {
      // Round metal dome helmet
      ctx.fillStyle = OCEAN_THEME.steelMid;
      ctx.beginPath();
      ctx.arc(0, -size * 0.1, size * 0.33, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Chunky front tower shield protecting the forward edge
      const sy = dir < 0 ? -size * 0.34 : size * 0.16;
      ctx.fillStyle = light;
      roundRectPath(ctx, -size * 0.38, sy, size * 0.76, size * 0.22, size * 0.09);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = OCEAN_THEME.gold;
      ctx.beginPath();
      ctx.arc(0, sy + size * 0.11, size * 0.065, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (type === 'archer') {
      // Leafy Robin-hood beret with feather
      ctx.fillStyle = OCEAN_THEME.archerLeaf;
      ctx.beginPath();
      ctx.ellipse(0, -size * 0.21, size * 0.31, size * 0.14, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = OCEAN_THEME.gold;
      ctx.beginPath();
      ctx.ellipse(size * 0.22, -size * 0.33, size * 0.06, size * 0.13, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cute wooden bow on side
      ctx.save();
      ctx.translate(size * 0.31, 0);
      ctx.strokeStyle = '#9a5e32';
      ctx.lineWidth = lw * 1.15;
      ctx.beginPath();
      ctx.arc(-size * 0.04, 0, size * 0.22, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = Math.max(1, lw * 0.45);
      ctx.beginPath();
      ctx.moveTo(-size * 0.01, -size * 0.21);
      ctx.lineTo(-size * 0.01, size * 0.21);
      ctx.stroke();
      ctx.restore();
    } else if (type === 'knight') {
      // Plumed knight helm + golden jousting lance
      ctx.fillStyle = OCEAN_THEME.steelLight;
      ctx.beginPath();
      ctx.arc(0, -size * 0.12, size * 0.31, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Plume
      ctx.fillStyle = OCEAN_THEME.gold;
      ctx.beginPath();
      ctx.ellipse(0, -size * 0.42, size * 0.1, size * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Lance pointing forward
      ctx.fillStyle = OCEAN_THEME.gold;
      ctx.beginPath();
      ctx.moveTo(size * 0.28, dir < 0 ? -size * 0.54 : size * 0.54);
      ctx.lineTo(size * 0.2, 0);
      ctx.lineTo(size * 0.36, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (type === 'bomber') {
      // Warm amber beanie + round cartoon bomb with sparking fuse!
      ctx.fillStyle = OCEAN_THEME.bomberAmber;
      ctx.beginPath();
      ctx.arc(0, -size * 0.12, size * 0.3, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Bomb held overhead/side
      const bx = size * 0.28;
      const by = -size * 0.22;
      ctx.fillStyle = '#3c3947';
      ctx.beginPath();
      ctx.arc(bx, by, size * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Spark!
      ctx.fillStyle = '#ffe052';
      ctx.beginPath();
      ctx.arc(bx + size * 0.12, by - size * 0.18, size * 0.075, 0, Math.PI * 2);
      ctx.fill();
    }

    drawFace(ctx, 0, size * 0.02, size * 0.88, mood);
  }

  // Hit flash overlay
  if (hitFlash > 0.01) {
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.75, hitFlash * 3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.42, size * 0.39, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  if (opts.showHpBar && opts.hpRatio !== undefined && opts.hpRatio < 0.999) {
    drawMiniHpBar(ctx, x, y - size * 0.56, size * 0.72, Math.max(4, size * 0.11), opts.hpRatio, team);
  }
}

export function drawCabin(
  ctx: CanvasRenderingContext2D,
  team: Team,
  x: number,
  y: number,
  size: number,
  hpRatio: number,
  time: number,
  hitFlash = 0
): void {
  const main = teamMain(team);
  const dark = teamDark(team);
  const lw = Math.max(2, size * 0.055);
  const wave = Math.sin(time * 5.2 + team * 2) * size * 0.06;

  ctx.save();
  ctx.translate(x, y);

  // Soft deck shadow
  ctx.fillStyle = 'rgba(46, 30, 20, 0.26)';
  roundRectPath(ctx, -size * 0.44, -size * 0.32, size * 0.88, size * 0.78, size * 0.16);
  ctx.fill();

  // Sticker rim
  ctx.fillStyle = OCEAN_THEME.stickerWhite;
  roundRectPath(ctx, -size * 0.46, -size * 0.44, size * 0.92, size * 0.88, size * 0.18);
  ctx.fill();

  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;
  ctx.lineJoin = 'round';

  // Cozy wooden cabin walls
  ctx.fillStyle = '#f8e3be';
  roundRectPath(ctx, -size * 0.39, -size * 0.22, size * 0.78, size * 0.6, size * 0.12);
  ctx.fill();
  ctx.stroke();

  // Plank accent lines
  ctx.strokeStyle = 'rgba(130, 88, 52, 0.35)';
  ctx.lineWidth = Math.max(1, lw * 0.5);
  ctx.beginPath();
  ctx.moveTo(-size * 0.37, 0.02 * size);
  ctx.lineTo(size * 0.37, 0.02 * size);
  ctx.moveTo(-size * 0.37, 0.2 * size);
  ctx.lineTo(size * 0.37, 0.2 * size);
  ctx.stroke();

  // Peaked roof in team colour
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;
  ctx.fillStyle = main;
  ctx.beginPath();
  ctx.moveTo(-size * 0.45, -size * 0.14);
  ctx.lineTo(0, -size * 0.46);
  ctx.lineTo(size * 0.45, -size * 0.14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Roof ridge trim
  ctx.fillStyle = dark;
  roundRectPath(ctx, -size * 0.43, -size * 0.19, size * 0.86, size * 0.1, size * 0.05);
  ctx.fill();
  ctx.stroke();

  // Cute circular brass porthole with glowing cabin window
  ctx.fillStyle = OCEAN_THEME.gold;
  ctx.beginPath();
  ctx.arc(0, size * 0.12, size * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = hpRatio > 0.35 ? '#fff3a8' : '#ffb8a0';
  ctx.beginPath();
  ctx.arc(0, size * 0.12, size * 0.115, 0, Math.PI * 2);
  ctx.fill();

  // Crown emblem on roof peak + tiny waving pennant
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.45);
  ctx.lineTo(0, -size * 0.69);
  ctx.stroke();

  ctx.fillStyle = OCEAN_THEME.gold;
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.68);
  ctx.lineTo(size * 0.28, -size * 0.6 + wave);
  ctx.lineTo(0, -size * 0.51);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Progressive battle damage cracks
  if (hpRatio < 0.72) {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = Math.max(1.4, lw * 0.65);
    ctx.beginPath();
    ctx.moveTo(-size * 0.26, -size * 0.06);
    ctx.lineTo(-size * 0.15, size * 0.08);
    ctx.lineTo(-size * 0.22, size * 0.22);
    ctx.stroke();
  }
  if (hpRatio < 0.38) {
    ctx.beginPath();
    ctx.moveTo(size * 0.24, -size * 0.08);
    ctx.lineTo(size * 0.14, size * 0.12);
    ctx.lineTo(size * 0.26, size * 0.25);
    ctx.stroke();
  }

  if (hitFlash > 0.01) {
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.75, hitFlash * 3)})`;
    roundRectPath(ctx, -size * 0.45, -size * 0.45, size * 0.9, size * 0.88, size * 0.16);
    ctx.fill();
  }

  ctx.restore();

  if (hpRatio < 0.999) {
    drawMiniHpBar(ctx, x, y + size * 0.42, size * 0.82, Math.max(5, size * 0.12), hpRatio, team);
  }
}

export function drawBarricade(
  ctx: CanvasRenderingContext2D,
  team: Team,
  x: number,
  y: number,
  size: number,
  hpRatio = 1,
  hitFlash = 0
): void {
  const lw = Math.max(1.8, size * 0.055);
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(46, 30, 20, 0.22)';
  roundRectPath(ctx, -size * 0.4, -size * 0.24, size * 0.8, size * 0.62, size * 0.12);
  ctx.fill();

  ctx.fillStyle = OCEAN_THEME.stickerWhite;
  roundRectPath(ctx, -size * 0.42, -size * 0.34, size * 0.84, size * 0.68, size * 0.14);
  ctx.fill();

  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;
  ctx.lineJoin = 'round';

  // Three sturdy timber posts
  const postW = size * 0.22;
  for (let i = -1; i <= 1; i++) {
    ctx.fillStyle = i === 0 ? '#d89b5e' : '#c6874a';
    roundRectPath(ctx, i * size * 0.23 - postW / 2, -size * 0.3, postW, size * 0.6, size * 0.07);
    ctx.fill();
    ctx.stroke();
  }

  // Horizontal cross-beam with team paint stripe
  ctx.fillStyle = '#e7b57d';
  roundRectPath(ctx, -size * 0.39, -size * 0.1, size * 0.78, size * 0.22, size * 0.06);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = teamMain(team);
  roundRectPath(ctx, -size * 0.32, -size * 0.04, size * 0.64, size * 0.1, size * 0.04);
  ctx.fill();

  if (hpRatio < 0.6) {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = Math.max(1.3, lw * 0.6);
    ctx.beginPath();
    ctx.moveTo(-size * 0.12, -size * 0.2);
    ctx.lineTo(size * 0.05, 0.04 * size);
    ctx.lineTo(-size * 0.06, 0.22 * size);
    ctx.stroke();
  }

  if (hitFlash > 0.01) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.7, hitFlash * 3)})`;
    roundRectPath(ctx, -size * 0.4, -size * 0.32, size * 0.8, size * 0.64, size * 0.12);
    ctx.fill();
  }

  ctx.restore();

  if (hpRatio < 0.999) {
    drawMiniHpBar(ctx, x, y - size * 0.44, size * 0.68, Math.max(4, size * 0.1), hpRatio, team);
  }
}

export function drawRailSegment(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  thickness: number,
  team: Team,
  hpRatio = 1,
  hitFlash = 0
): void {
  ctx.save();
  ctx.lineCap = 'round';
  // Outer outline
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = thickness + 4;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  // Warm wooden fence beam (cracks/darkens slightly when hurt)
  ctx.strokeStyle = hitFlash > 0.01 ? '#ffffff' : hpRatio < 0.5 ? '#c67d47' : '#f2c58a';
  ctx.lineWidth = thickness;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  // Cute end posts painted in team tint
  const postR = thickness * 0.62;
  ctx.fillStyle = teamMain(team);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.8;
  for (const [px, py] of [
    [x1, y1],
    [x2, y2]
  ]) {
    ctx.beginPath();
    ctx.arc(px, py, postR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawRamProw(
  ctx: CanvasRenderingContext2D,
  cx: number,
  prowY: number,
  cellSize: number,
  dir: -1 | 1, // -1 points up (team 0), +1 points down (team 1)
  team: Team
): void {
  ctx.save();
  ctx.translate(cx, prowY);
  const w = cellSize * 0.72;
  const tipLen = cellSize * 0.44;
  const lw = Math.max(1.8, cellSize * 0.055);
  ctx.lineWidth = lw;
  ctx.strokeStyle = OUTLINE;
  ctx.lineJoin = 'round';

  // Iron-banded wooden ram head jutting out of the prow
  ctx.fillStyle = OCEAN_THEME.woodDark;
  roundRectPath(ctx, -w * 0.42, dir < 0 ? -tipLen * 0.52 : -tipLen * 0.08, w * 0.84, tipLen * 0.6, 5);
  ctx.fill();
  ctx.stroke();

  // Pointed iron prow wedge
  ctx.fillStyle = OCEAN_THEME.steelMid;
  ctx.beginPath();
  ctx.moveTo(-w * 0.46, dir * tipLen * 0.34);
  ctx.lineTo(0, dir * tipLen);
  ctx.lineTo(w * 0.46, dir * tipLen * 0.34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Team badge bolt
  ctx.fillStyle = teamMain(team);
  ctx.beginPath();
  ctx.arc(0, dir * tipLen * 0.38, cellSize * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

export function drawComponentIcon(
  ctx: CanvasRenderingContext2D,
  type: ComponentType,
  size: number,
  team: Team = 0
): void {
  const cx = size / 2;
  const cy = size / 2;
  ctx.clearRect(0, 0, size, size);

  if (type === 'cabin') {
    drawCabin(ctx, team, cx, cy + size * 0.05, size * 0.78, 1, 0);
    return;
  }
  if (type === 'barricade') {
    drawBarricade(ctx, team, cx, cy, size * 0.85, 1);
    return;
  }
  if (type === 'rail') {
    // Draw miniature angled wooden deck rail with posts
    drawRailSegment(ctx, size * 0.18, size * 0.64, size * 0.82, size * 0.36, size * 0.14, team, 1);
    return;
  }
  if (type === 'ram') {
    drawRamProw(ctx, cx, cy + size * 0.14, size * 0.9, -1, team);
    return;
  }
  drawSoldierMascot(ctx, type, team, cx, cy + size * 0.04, size * 0.82, {
    mood: 'idle',
    time: 0,
    facingY: -1
  });
}

export function railEdgeLabel(edge: RailEdge): string {
  if (edge === 'left') return 'Left Edge';
  if (edge === 'right') return 'Right Edge';
  return 'Rear Stern';
}
