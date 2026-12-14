import { OCEAN_THEME } from '../config/themes.ts';
import type { ComponentType, RailEdge, SoldierType, Team } from '../engine/types.ts';

export type MascotMood = 'idle' | 'attack' | 'panic' | 'block' | 'ko';

export interface MascotDrawOpts {
  mood?: MascotMood;
  time?: number;
  hpRatio?: number;
  facingX?: number;
  facingY?: number;
  vx?: number;
  vy?: number;
  charging?: boolean;
  hitFlash?: number;
  attackFlash?: number;
  blockFlash?: number;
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
  const atk = opts.attackFlash ?? (mood === 'attack' ? 0.16 : 0);
  const blk = opts.blockFlash ?? (mood === 'block' ? 0.16 : 0);
  const vx = opts.vx ?? 0;
  const dir = opts.facingY !== undefined ? (opts.facingY < 0 ? -1 : 1) : team === 0 ? -1 : 1;
  const bobPhase = t * 5.4 + x * 0.07;
  const bob = mood === 'panic' ? Math.sin(t * 24) * size * 0.055 : Math.sin(bobPhase) * size * 0.028;

  // Squash & stretch: gentle breathing + attack lunge + hit recoil
  let scaleX = 1 + Math.sin(bobPhase) * 0.028;
  let scaleY = 1 - Math.sin(bobPhase) * 0.028;
  let lungeY = 0;
  if (atk > 0.01) {
    const k = Math.min(1, atk * 5.5);
    scaleX *= 1 - 0.07 * k;
    scaleY *= 1 + 0.08 * k;
    lungeY = dir * size * 0.065 * k;
  }
  if (hitFlash > 0.01) {
    const h = Math.min(1, hitFlash * 4.5);
    scaleX *= 1 + 0.14 * h;
    scaleY *= 1 - 0.12 * h;
  }
  const lean = Math.max(-0.22, Math.min(0.22, vx * 0.055));

  ctx.save();
  ctx.translate(x, y + bob + lungeY);

  // Soft ground contact shadow (stays grounded below bob)
  ctx.fillStyle = 'rgba(42, 28, 20, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, size * 0.36 - bob * 0.5, size * 0.36, size * 0.135, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(lean);
  ctx.scale(scaleX, scaleY);

  const main = teamMain(team);
  const dark = teamDark(team);
  const light = teamLight(team);
  const lw = Math.max(1.8, size * 0.055);
  ctx.lineWidth = lw;
  ctx.strokeStyle = OUTLINE;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Golden speed aura + motion streaks when Knight charges
  if (opts.charging) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 226, 128, 0.28)';
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.52, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = OCEAN_THEME.gold;
    ctx.lineWidth = lw * 1.35;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.48, 0, Math.PI * 2);
    ctx.stroke();

    // Trailing speed lines behind the charging knight
    ctx.strokeStyle = '#fff5c2';
    ctx.lineWidth = Math.max(1.6, lw * 0.75);
    for (const sx of [-size * 0.28, 0, size * 0.28]) {
      ctx.beginPath();
      ctx.moveTo(sx, -dir * size * 0.38);
      ctx.lineTo(sx, -dir * size * 0.68);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (type === 'cannon') {
    const recoil = atk > 0.01 ? -dir * Math.min(1, atk * 6) * size * 0.11 : 0;
    const carriageY = dir < 0 ? size * 0.05 : -size * 0.18;
    const wheelY = dir < 0 ? size * 0.25 : size * 0.04;

    // Dumpling Cannon: wooden carriage + plump cannonball crew hat + brass barrel
    ctx.fillStyle = OCEAN_THEME.woodDark;
    roundRectPath(ctx, -size * 0.34, carriageY, size * 0.68, size * 0.28, size * 0.09);
    ctx.fill();
    // Carriage bottom cel-shadow
    ctx.fillStyle = 'rgba(67, 40, 24, 0.24)';
    roundRectPath(ctx, -size * 0.33, carriageY + size * 0.17, size * 0.66, size * 0.1, size * 0.05);
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    roundRectPath(ctx, -size * 0.34, carriageY, size * 0.68, size * 0.28, size * 0.09);
    ctx.stroke();

    // Cute side wheels with hubcap dot
    for (const wx of [-size * 0.29, size * 0.29]) {
      ctx.fillStyle = '#73503c';
      ctx.beginPath();
      ctx.arc(wx, wheelY, size * 0.105, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = OCEAN_THEME.gold;
      ctx.beginPath();
      ctx.arc(wx, wheelY, size * 0.036, 0, Math.PI * 2);
      ctx.fill();
    }

    // Plump iron/plum barrel pointing toward enemy (recoils on fire)
    ctx.save();
    ctx.translate(0, recoil);
    const barrelY = dir < 0 ? -size * 0.44 : -size * 0.01;
    ctx.fillStyle = OCEAN_THEME.cannonPlum;
    roundRectPath(ctx, -size * 0.2, barrelY, size * 0.4, size * 0.46, size * 0.15);
    ctx.fill();
    // Glossy left highlight on barrel
    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    roundRectPath(ctx, -size * 0.13, barrelY + size * 0.06, size * 0.075, size * 0.32, size * 0.04);
    ctx.fill();
    // Right-side cel shadow on barrel
    ctx.fillStyle = 'rgba(42, 26, 78, 0.24)';
    roundRectPath(ctx, size * 0.08, barrelY + size * 0.04, size * 0.1, size * 0.38, size * 0.04);
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    roundRectPath(ctx, -size * 0.2, barrelY, size * 0.4, size * 0.46, size * 0.15);
    ctx.stroke();

    // Gold barrel band
    ctx.fillStyle = OCEAN_THEME.gold;
    roundRectPath(ctx, -size * 0.22, dir < 0 ? -size * 0.34 : size * 0.23, size * 0.44, size * 0.11, size * 0.04);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Adorable chibi gunner mochi head peeking behind barrel
    const headY = dir < 0 ? size * 0.12 : -size * 0.16;
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.ellipse(0, headY, size * 0.28, size * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff5e8';
    ctx.beginPath();
    ctx.ellipse(0, headY + size * 0.02, size * 0.22, size * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
    drawFace(ctx, 0, headY + size * 0.02, size * 0.72, mood);
  } else {
    // Chibi mochi body
    const bodyW = type === 'shield' ? size * 0.39 : type === 'knight' ? size * 0.35 : size * 0.33;
    const bodyH = type === 'shield' ? size * 0.34 : type === 'knight' ? size * 0.3 : size * 0.31;

    // Knight wooden rocking pony base
    if (type === 'knight') {
      // Curved wooden rocking runners peeking under pony
      ctx.strokeStyle = '#9a6134';
      ctx.lineWidth = Math.max(2, lw * 1.15);
      ctx.beginPath();
      ctx.arc(0, size * 0.06, size * 0.41, Math.PI * 0.24, Math.PI * 0.76);
      ctx.stroke();
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = lw;

      ctx.fillStyle = '#f2d0a7';
      ctx.beginPath();
      ctx.ellipse(0, size * 0.23, size * 0.4, size * 0.19, 0, 0, Math.PI * 2);
      ctx.fill();
      // Pony cel-shadow
      ctx.fillStyle = 'rgba(155, 102, 54, 0.26)';
      ctx.beginPath();
      ctx.ellipse(0, size * 0.29, size * 0.34, size * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = OUTLINE;
      ctx.beginPath();
      ctx.ellipse(0, size * 0.23, size * 0.4, size * 0.19, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Cute pony ears peeking out to the sides
      ctx.fillStyle = '#d99f6c';
      ctx.beginPath();
      ctx.ellipse(-size * 0.34, size * 0.07, size * 0.065, size * 0.105, -0.5, 0, Math.PI * 2);
      ctx.ellipse(size * 0.34, size * 0.07, size * 0.065, size * 0.105, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Tunic / plush body with cel-shading crescent & top gloss
    ctx.save();
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.ellipse(0, size * 0.04, bodyW, bodyH, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.clip();

    // Bottom crescent cel-shadow
    ctx.fillStyle = dark;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.ellipse(0, size * 0.18, bodyW * 1.05, bodyH * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft top-left vinyl highlight
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.26;
    ctx.beginPath();
    ctx.ellipse(-bodyW * 0.32, -bodyH * 0.48, bodyW * 0.34, bodyH * 0.18, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Crisp outer tunic outline
    ctx.strokeStyle = OUTLINE;
    ctx.beginPath();
    ctx.ellipse(0, size * 0.04, bodyW, bodyH, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Inner cream face
    ctx.fillStyle = '#fff5e8';
    ctx.beginPath();
    ctx.ellipse(0, size * 0.02, bodyW * 0.78, bodyH * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    // Role headgear & cute toy weapons
    if (type === 'swordsman') {
      // Headband with glossy accent
      ctx.fillStyle = dark;
      roundRectPath(ctx, -size * 0.3, -size * 0.28, size * 0.6, size * 0.14, size * 0.06);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      roundRectPath(ctx, -size * 0.24, -size * 0.26, size * 0.32, size * 0.04, size * 0.02);
      ctx.fill();
      ctx.strokeStyle = OUTLINE;
      roundRectPath(ctx, -size * 0.3, -size * 0.28, size * 0.6, size * 0.14, size * 0.06);
      ctx.stroke();

      // Toy sword raised to side with animated swing & blade gleam
      const swing = atk > 0.01 ? (dir < 0 ? -0.78 : 0.78) * Math.min(1, atk * 5.5) : 0;
      ctx.save();
      ctx.translate(size * 0.31, -size * 0.02);
      ctx.rotate(0.28 + swing);
      ctx.fillStyle = OCEAN_THEME.steelLight;
      roundRectPath(ctx, -size * 0.065, -size * 0.39, size * 0.13, size * 0.37, size * 0.06);
      ctx.fill();
      // Gleaming blade edge
      ctx.fillStyle = '#ffffff';
      roundRectPath(ctx, -size * 0.04, -size * 0.35, size * 0.036, size * 0.27, size * 0.02);
      ctx.fill();
      ctx.strokeStyle = OUTLINE;
      roundRectPath(ctx, -size * 0.065, -size * 0.39, size * 0.13, size * 0.37, size * 0.06);
      ctx.stroke();
      ctx.fillStyle = OCEAN_THEME.gold;
      roundRectPath(ctx, -size * 0.12, -size * 0.05, size * 0.24, size * 0.08, size * 0.03);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (type === 'shield') {
      // Round metal dome helmet with specular gleam
      ctx.fillStyle = OCEAN_THEME.steelMid;
      ctx.beginPath();
      ctx.arc(0, -size * 0.1, size * 0.33, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.ellipse(-size * 0.11, -size * 0.28, size * 0.09, size * 0.045, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = OUTLINE;
      ctx.beginPath();
      ctx.arc(0, -size * 0.1, size * 0.33, Math.PI, 0);
      ctx.closePath();
      ctx.stroke();

      // Chunky front tower shield held across lower torso (jolts toward enemy on block)
      const blockPush = blk > 0.01 ? dir * Math.min(1, blk * 6) * size * 0.07 : 0;
      const sy = size * 0.16 + blockPush;
      ctx.fillStyle = light;
      roundRectPath(ctx, -size * 0.38, sy, size * 0.76, size * 0.22, size * 0.09);
      ctx.fill();
      // Shield top highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      roundRectPath(ctx, -size * 0.32, sy + size * 0.025, size * 0.64, size * 0.06, size * 0.03);
      ctx.fill();
      ctx.strokeStyle = OUTLINE;
      roundRectPath(ctx, -size * 0.38, sy, size * 0.76, size * 0.22, size * 0.09);
      ctx.stroke();

      // Gold shield boss
      ctx.fillStyle = OCEAN_THEME.gold;
      ctx.beginPath();
      ctx.arc(0, sy + size * 0.11, size * 0.068, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Translucent cyan block energy arc when deflecting (faces enemy direction)
      if (blk > 0.02) {
        ctx.save();
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = lw * 1.25;
        ctx.globalAlpha = Math.min(0.95, blk * 4.5);
        ctx.beginPath();
        if (dir < 0) {
          ctx.arc(0, -size * 0.08, size * 0.46, Math.PI * 1.15, Math.PI * 1.85);
        } else {
          ctx.arc(0, sy + size * 0.1, size * 0.45, Math.PI * 0.15, Math.PI * 0.85);
        }
        ctx.stroke();
        ctx.restore();
      }
    } else if (type === 'archer') {
      // Leafy Robin-hood beret with feather & highlight
      ctx.fillStyle = OCEAN_THEME.archerLeaf;
      ctx.beginPath();
      ctx.ellipse(0, -size * 0.21, size * 0.31, size * 0.14, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.beginPath();
      ctx.ellipse(-size * 0.08, -size * 0.25, size * 0.13, size * 0.045, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = OUTLINE;
      ctx.beginPath();
      ctx.ellipse(0, -size * 0.21, size * 0.31, size * 0.14, -0.1, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = OCEAN_THEME.gold;
      ctx.beginPath();
      ctx.ellipse(size * 0.22, -size * 0.33, size * 0.06, size * 0.13, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cute wooden bow on side (string pulls taut on attack)
      const pull = atk > 0.01 ? Math.min(1, atk * 5) * size * 0.09 : 0;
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
      ctx.lineTo(-size * 0.01 - pull, 0);
      ctx.lineTo(-size * 0.01, size * 0.21);
      ctx.stroke();
      ctx.restore();
    } else if (type === 'knight') {
      // Plumed knight helm with metallic sheen + fluttering plume
      ctx.fillStyle = OCEAN_THEME.steelLight;
      ctx.beginPath();
      ctx.arc(0, -size * 0.12, size * 0.31, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(-size * 0.1, -size * 0.29, size * 0.08, size * 0.04, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = OUTLINE;
      ctx.beginPath();
      ctx.arc(0, -size * 0.12, size * 0.31, Math.PI, 0);
      ctx.closePath();
      ctx.stroke();

      // Fluttering plume
      const flutter = Math.sin(t * 10 + x) * size * 0.03;
      ctx.fillStyle = OCEAN_THEME.gold;
      ctx.beginPath();
      ctx.ellipse(flutter, -size * 0.42, size * 0.1, size * 0.13, flutter * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Golden jousting lance pointing forward (thrusts on attack/charge)
      const thrust = (opts.charging ? size * 0.12 : 0) + (atk > 0.01 ? Math.min(1, atk * 5) * size * 0.14 : 0);
      ctx.fillStyle = OCEAN_THEME.gold;
      ctx.beginPath();
      ctx.moveTo(size * 0.28, dir * (size * 0.54 + thrust));
      ctx.lineTo(size * 0.2, dir * thrust * 0.4);
      ctx.lineTo(size * 0.36, dir * thrust * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (type === 'bomber') {
      // Warm amber beanie with glossy highlight
      ctx.fillStyle = OCEAN_THEME.bomberAmber;
      ctx.beginPath();
      ctx.arc(0, -size * 0.12, size * 0.3, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.beginPath();
      ctx.ellipse(-size * 0.1, -size * 0.27, size * 0.09, size * 0.04, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = OUTLINE;
      ctx.beginPath();
      ctx.arc(0, -size * 0.12, size * 0.3, Math.PI, 0);
      ctx.closePath();
      ctx.stroke();

      // Bomb held overhead/side with glossy specular & flickering fuse spark
      const lift = atk > 0.01 ? -Math.min(1, atk * 5) * size * 0.1 : 0;
      const bx = size * 0.28;
      const by = -size * 0.22 + lift;
      ctx.fillStyle = '#3c3947';
      ctx.beginPath();
      ctx.arc(bx, by, size * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.beginPath();
      ctx.arc(bx - size * 0.05, by - size * 0.05, size * 0.045, 0, Math.PI * 2);
      ctx.fill();

      // Flickering fuse spark
      const sparkR = size * (0.065 + Math.abs(Math.sin(t * 22)) * 0.035);
      ctx.fillStyle = '#ff964f';
      ctx.beginPath();
      ctx.arc(bx + size * 0.12, by - size * 0.18, sparkR * 1.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff394';
      ctx.beginPath();
      ctx.arc(bx + size * 0.12, by - size * 0.18, sparkR * 0.72, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'ninja') {
      // Fluttering team scarf tail behind the shinobi
      const flutter = Math.sin(t * 11 + x * 0.1) * size * 0.06;
      ctx.fillStyle = main;
      ctx.beginPath();
      ctx.moveTo(-size * 0.2, size * 0.1);
      ctx.quadraticCurveTo(-size * 0.46, size * 0.04 + flutter, -size * 0.54, size * 0.25 + flutter);
      ctx.lineTo(-size * 0.3, size * 0.28 + flutter * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Slate-indigo shinobi hood & outfit with kawaii vinyl sheen
      ctx.save();
      ctx.fillStyle = '#3d4263';
      ctx.beginPath();
      ctx.ellipse(0, size * 0.02, size * 0.36, size * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.clip();
      ctx.fillStyle = 'rgba(20, 22, 42, 0.3)';
      ctx.beginPath();
      ctx.ellipse(0, size * 0.18, size * 0.38, size * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.beginPath();
      ctx.ellipse(-size * 0.12, -size * 0.18, size * 0.14, size * 0.07, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = OUTLINE;
      ctx.beginPath();
      ctx.ellipse(0, size * 0.02, size * 0.36, size * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Team-colored ninja headband + forehead metal plate
      ctx.fillStyle = main;
      roundRectPath(ctx, -size * 0.36, -size * 0.24, size * 0.72, size * 0.14, size * 0.06);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#dfe7f5';
      roundRectPath(ctx, -size * 0.14, -size * 0.22, size * 0.28, size * 0.1, size * 0.03);
      ctx.fill();
      ctx.stroke();

      // Team-colored scarf collar across lower torso for instant Blue/Red readability
      ctx.fillStyle = main;
      roundRectPath(ctx, -size * 0.3, size * 0.13, size * 0.6, size * 0.13, size * 0.06);
      ctx.fill();
      ctx.stroke();

      // Warm face opening under the shinobi mask
      ctx.fillStyle = '#fff4df';
      roundRectPath(ctx, -size * 0.24, -size * 0.09, size * 0.48, size * 0.17, size * 0.08);
      ctx.fill();
      ctx.stroke();

      // Gleaming short katana on the right side (swings forward on attack!)
      const slashAng = atk > 0.01 ? -0.95 * Math.min(1, atk * 5) : 0;
      ctx.save();
      ctx.translate(size * 0.31, size * 0.06);
      ctx.rotate(slashAng + 0.25);
      ctx.fillStyle = '#eef4ff';
      ctx.beginPath();
      ctx.moveTo(-size * 0.04, 0);
      ctx.lineTo(size * 0.05, -size * 0.36);
      ctx.lineTo(size * 0.08, -size * 0.3);
      ctx.lineTo(size * 0.03, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f5c04f';
      roundRectPath(ctx, -size * 0.06, -size * 0.02, size * 0.12, size * 0.05, size * 0.02);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    drawFace(ctx, 0, type === 'ninja' ? 0 : size * 0.02, size * (type === 'ninja' ? 0.78 : 0.88), mood);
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

  // Soft deck shadow grounded under cabin walls
  ctx.fillStyle = 'rgba(46, 30, 20, 0.28)';
  roundRectPath(ctx, -size * 0.41, -size * 0.15, size * 0.82, size * 0.6, size * 0.13);
  ctx.fill();

  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;
  ctx.lineJoin = 'round';

  // Cozy wooden cabin walls with warm bottom shading & roof overhang shadow
  ctx.fillStyle = '#f8e3be';
  roundRectPath(ctx, -size * 0.39, -size * 0.22, size * 0.78, size * 0.6, size * 0.12);
  ctx.fill();
  ctx.fillStyle = 'rgba(155, 102, 54, 0.16)';
  roundRectPath(ctx, -size * 0.37, -size * 0.12, size * 0.74, size * 0.09, size * 0.04);
  ctx.fill();
  ctx.fillStyle = 'rgba(155, 102, 54, 0.18)';
  roundRectPath(ctx, -size * 0.37, size * 0.25, size * 0.74, size * 0.11, size * 0.06);
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  roundRectPath(ctx, -size * 0.39, -size * 0.22, size * 0.78, size * 0.6, size * 0.12);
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

  // Peaked roof in team colour with sunlit left slope & shaded right slope
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;
  ctx.fillStyle = main;
  ctx.beginPath();
  ctx.moveTo(-size * 0.45, -size * 0.14);
  ctx.lineTo(0, -size * 0.46);
  ctx.lineTo(size * 0.45, -size * 0.14);
  ctx.closePath();
  ctx.fill();

  // Left roof highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.beginPath();
  ctx.moveTo(-size * 0.38, -size * 0.16);
  ctx.lineTo(0, -size * 0.43);
  ctx.lineTo(0, -size * 0.16);
  ctx.closePath();
  ctx.fill();

  // Right roof cel-shadow
  ctx.fillStyle = 'rgba(30, 20, 40, 0.12)';
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.43);
  ctx.lineTo(size * 0.38, -size * 0.16);
  ctx.lineTo(0, -size * 0.16);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-size * 0.45, -size * 0.14);
  ctx.lineTo(0, -size * 0.46);
  ctx.lineTo(size * 0.45, -size * 0.14);
  ctx.closePath();
  ctx.stroke();

  // Roof ridge trim
  ctx.fillStyle = dark;
  roundRectPath(ctx, -size * 0.43, -size * 0.19, size * 0.86, size * 0.1, size * 0.05);
  ctx.fill();
  ctx.stroke();

  // Cute circular brass porthole with glowing cabin window & glass reflection
  ctx.fillStyle = OCEAN_THEME.gold;
  ctx.beginPath();
  ctx.arc(0, size * 0.12, size * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = hpRatio > 0.35 ? '#fff3a8' : '#ffb8a0';
  ctx.beginPath();
  ctx.arc(0, size * 0.12, size * 0.115, 0, Math.PI * 2);
  ctx.fill();

  // Porthole glass specular dot
  ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.beginPath();
  ctx.arc(-size * 0.04, size * 0.08, size * 0.036, 0, Math.PI * 2);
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

  // Rising smoke wisps when cabin is heavily damaged
  if (hpRatio < 0.52 && time > 0) {
    for (let i = 0; i < 3; i++) {
      const phase = (time * 1.15 + i * 0.33) % 1;
      const sx = Math.sin(time * 3 + i * 2.2) * size * 0.12 + (i - 1) * size * 0.1;
      const sy = -size * 0.28 - phase * size * 0.45;
      const sr = size * (0.07 + phase * 0.08);
      ctx.fillStyle = `rgba(95, 84, 96, ${((1 - phase) * 0.42).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (hitFlash > 0.01) {
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.75, hitFlash * 3)})`;
    roundRectPath(ctx, -size * 0.45, -size * 0.45, size * 0.9, size * 0.88, size * 0.16);
    ctx.fill();
  }

  ctx.restore();

  if (hpRatio < 0.999) {
    drawMiniHpBar(ctx, x, y + size * 0.45, size * 0.82, Math.max(5, size * 0.12), hpRatio, team);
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

  ctx.fillStyle = 'rgba(46, 30, 20, 0.26)';
  roundRectPath(ctx, -size * 0.37, -size * 0.2, size * 0.74, size * 0.56, size * 0.1);
  ctx.fill();

  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;
  ctx.lineJoin = 'round';

  // Three sturdy timber posts with top bevel highlight
  const postW = size * 0.22;
  for (let i = -1; i <= 1; i++) {
    const px = i * size * 0.23 - postW / 2;
    ctx.fillStyle = i === 0 ? '#d89b5e' : '#c6874a';
    roundRectPath(ctx, px, -size * 0.3, postW, size * 0.6, size * 0.07);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 245, 220, 0.26)';
    roundRectPath(ctx, px + size * 0.025, -size * 0.27, postW * 0.36, size * 0.52, size * 0.03);
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    roundRectPath(ctx, px, -size * 0.3, postW, size * 0.6, size * 0.07);
    ctx.stroke();
  }

  // Horizontal cross-beam with team paint stripe & rivets
  ctx.fillStyle = '#e7b57d';
  roundRectPath(ctx, -size * 0.39, -size * 0.1, size * 0.78, size * 0.22, size * 0.06);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = teamMain(team);
  roundRectPath(ctx, -size * 0.32, -size * 0.04, size * 0.64, size * 0.1, size * 0.04);
  ctx.fill();

  // Iron rivets on beam ends
  ctx.fillStyle = OCEAN_THEME.steelLight;
  for (const rx of [-size * 0.26, size * 0.26]) {
    ctx.beginPath();
    ctx.arc(rx, size * 0.01, size * 0.032, 0, Math.PI * 2);
    ctx.fill();
  }

  if (hpRatio < 0.6) {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = Math.max(1.5, lw * 0.68);
    ctx.beginPath();
    ctx.moveTo(-size * 0.14, -size * 0.22);
    ctx.lineTo(size * 0.05, 0.02 * size);
    ctx.lineTo(-size * 0.06, 0.24 * size);
    ctx.stroke();
  }
  if (hpRatio < 0.35) {
    // Second severe splinter crack when Barricade is about to break!
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = Math.max(1.5, lw * 0.72);
    ctx.beginPath();
    ctx.moveTo(size * 0.22, -size * 0.2);
    ctx.lineTo(size * 0.08, -size * 0.02);
    ctx.lineTo(size * 0.2, size * 0.22);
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
  // Wobble slightly on impact when stressed
  const wob = hitFlash > 0.01 ? Math.sin(hitFlash * 90) * 2.2 : 0;
  const isHoriz = Math.abs(x2 - x1) > Math.abs(y2 - y1);
  const wx1 = x1 + (isHoriz ? 0 : wob);
  const wy1 = y1 + (isHoriz ? wob : 0);
  const wx2 = x2 + (isHoriz ? 0 : wob);
  const wy2 = y2 + (isHoriz ? wob : 0);

  ctx.lineCap = 'round';
  // Outer outline
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = thickness + 4;
  ctx.beginPath();
  ctx.moveTo(wx1, wy1);
  ctx.lineTo(wx2, wy2);
  ctx.stroke();

  // Warm wooden fence beam (cracks/darkens when stressed)
  ctx.strokeStyle = hitFlash > 0.01 ? '#ffffff' : hpRatio < 0.35 ? '#a85a32' : hpRatio < 0.55 ? '#c67d47' : '#f2c58a';
  ctx.lineWidth = thickness;
  ctx.beginPath();
  ctx.moveTo(wx1, wy1);
  ctx.lineTo(wx2, wy2);
  ctx.stroke();

  // Subtle wood highlight along center of rail
  if (hitFlash <= 0.01) {
    ctx.strokeStyle = 'rgba(255, 250, 232, 0.42)';
    ctx.lineWidth = Math.max(1.2, thickness * 0.28);
    ctx.beginPath();
    ctx.moveTo(wx1, wy1);
    ctx.lineTo(wx2, wy2);
    ctx.stroke();
  }

  // Progressive jagged wood-stress crack in middle of rail below 55% HP
  if (hpRatio < 0.55) {
    const mx = (wx1 + wx2) * 0.5;
    const my = (wy1 + wy2) * 0.5;
    const r = thickness * 0.65;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    if (isHoriz) {
      ctx.moveTo(mx - r * 0.6, my - r * 0.8);
      ctx.lineTo(mx + r * 0.15, my);
      ctx.lineTo(mx - r * 0.4, my + r * 0.8);
    } else {
      ctx.moveTo(mx - r * 0.8, my - r * 0.6);
      ctx.lineTo(mx, my + r * 0.15);
      ctx.lineTo(mx + r * 0.8, my - r * 0.4);
    }
    ctx.stroke();
  }

  // Cute end posts painted in team tint with tiny glossy stud
  const postR = thickness * 0.62;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.8;
  for (const [px, py] of [
    [wx1, wy1],
    [wx2, wy2]
  ]) {
    ctx.fillStyle = teamMain(team);
    ctx.beginPath();
    ctx.arc(px, py, postR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.arc(px - postR * 0.28, py - postR * 0.28, postR * 0.28, 0, Math.PI * 2);
    ctx.fill();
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
  const tipLen = cellSize * 0.46;
  const lw = Math.max(1.8, cellSize * 0.055);
  ctx.lineWidth = lw;
  ctx.strokeStyle = OUTLINE;
  ctx.lineJoin = 'round';

  // Iron-banded wooden ram base jutting out of the prow
  ctx.fillStyle = OCEAN_THEME.woodDark;
  roundRectPath(ctx, -w * 0.42, dir < 0 ? -tipLen * 0.52 : -tipLen * 0.08, w * 0.84, tipLen * 0.6, 5);
  ctx.fill();
  ctx.stroke();

  // Pointed iron prow wedge with two-tone metallic bevel
  ctx.fillStyle = OCEAN_THEME.steelMid;
  ctx.beginPath();
  ctx.moveTo(-w * 0.46, dir * tipLen * 0.34);
  ctx.lineTo(0, dir * tipLen);
  ctx.lineTo(w * 0.46, dir * tipLen * 0.34);
  ctx.closePath();
  ctx.fill();

  // Bright metallic bevel on left half of wedge
  ctx.fillStyle = OCEAN_THEME.steelLight;
  ctx.beginPath();
  ctx.moveTo(-w * 0.4, dir * tipLen * 0.34);
  ctx.lineTo(0, dir * tipLen * 0.94);
  ctx.lineTo(0, dir * tipLen * 0.34);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-w * 0.46, dir * tipLen * 0.34);
  ctx.lineTo(0, dir * tipLen);
  ctx.lineTo(w * 0.46, dir * tipLen * 0.34);
  ctx.closePath();
  ctx.stroke();

  // Team badge bolt with specular dot
  ctx.fillStyle = teamMain(team);
  ctx.beginPath();
  ctx.arc(0, dir * tipLen * 0.38, cellSize * 0.095, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.arc(-cellSize * 0.025, dir * tipLen * 0.38 - cellSize * 0.025, cellSize * 0.03, 0, Math.PI * 2);
  ctx.fill();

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
