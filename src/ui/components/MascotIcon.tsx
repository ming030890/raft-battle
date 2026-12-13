import { h } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { drawComponentIcon } from '../../renderer/mascots.ts';
import type { ComponentType, Team } from '../../engine/types.ts';

interface MascotIconProps {
  type: ComponentType;
  size?: number;
  team?: Team;
}

export function MascotIcon({ type, size = 34, team = 0 }: MascotIconProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawComponentIcon(ctx, type, size, team);
  }, [type, size, team]);

  return (
    <canvas
      ref={ref}
      style={{ width: `${size}px`, height: `${size}px`, display: 'block', flexShrink: 0 }}
      aria-hidden="true"
    />
  );
}
