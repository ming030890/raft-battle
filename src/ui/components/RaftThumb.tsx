import { h } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { renderRaftThumb } from '../../renderer/thumbRenderer.ts';
import type { RaftBuild, Team } from '../../engine/types.ts';

interface RaftThumbProps {
  build: RaftBuild;
  width?: number;
  height?: number;
  team?: Team;
  className?: string;
}

export function RaftThumb({ build, width = 92, height = 78, team = 0, className = '' }: RaftThumbProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    renderRaftThumb(canvas, build, team);
  }, [build, width, height, team]);

  return (
    <canvas
      ref={ref}
      className={`raft-thumb ${className}`.trim()}
      style={{ width: `${width}px`, height: `${height}px` }}
    />
  );
}
