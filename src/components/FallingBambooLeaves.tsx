import React, { useEffect, useRef } from 'react';

interface BambooLeaf {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  wid: number;
  rot: number;
  rotSpeed: number;
  swayPhase: number;
  swaySpeed: number;
  tilt: number;
  tiltSpeed: number;
  alpha: number;
  shade: string;
  veinShade: string;
}

const LEAF_PALETTE: { shade: string; vein: string }[] = [
  { shade: '#4d7c3f', vein: '#86efac' },
  { shade: '#65a34e', vein: '#bbf7d0' },
  { shade: '#3f6a34', vein: '#6ee7b7' },
  { shade: '#789d4a', vein: '#d9f99d' },
  { shade: '#8ca852', vein: '#fef08a' },
];

export const FallingBambooLeaves: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const spawnLeaf = (initialScatter: boolean): BambooLeaf => {
      const w = canvas.width;
      const h = canvas.height;
      // Diagonal drift either from top-left toward bottom-right OR top-right toward bottom-left
      const fromLeft = Math.random() < 0.55;
      const palette = LEAF_PALETTE[Math.floor(Math.random() * LEAF_PALETTE.length)];
      const len = 18 + Math.random() * 20;

      return {
        x: initialScatter
          ? Math.random() * w
          : fromLeft
          ? Math.random() * (w * 0.75) - w * 0.1
          : w * 0.25 + Math.random() * (w * 0.85),
        y: initialScatter ? Math.random() * h : -30 - Math.random() * 140,
        vx: fromLeft ? 0.65 + Math.random() * 1.15 : -(0.65 + Math.random() * 1.15),
        vy: 1.05 + Math.random() * 1.35,
        len,
        wid: len * (0.2 + Math.random() * 0.08),
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.025,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.018 + Math.random() * 0.02,
        tilt: Math.random() * Math.PI,
        tiltSpeed: 0.018 + Math.random() * 0.025,
        alpha: 0.55 + Math.random() * 0.35,
        shade: palette.shade,
        veinShade: palette.vein,
      };
    };

    const leaves: BambooLeaf[] = Array.from({ length: 42 }, () => spawnLeaf(true));
    let rafId = 0;

    const drawLeaf = (l: BambooLeaf) => {
      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.rotate(l.rot);
      ctx.scale(1, 0.38 + Math.abs(Math.cos(l.tilt)) * 0.62);
      ctx.globalAlpha = l.alpha;

      // Tapered lance-shaped bamboo leaf ("lá trúc / lá tre")
      ctx.beginPath();
      ctx.moveTo(-l.len * 0.55, 0);
      ctx.quadraticCurveTo(0, -l.wid, l.len * 0.55, 0);
      ctx.quadraticCurveTo(0, l.wid, -l.len * 0.55, 0);
      ctx.closePath();
      ctx.fillStyle = l.shade;
      ctx.fill();

      // Delicate central midrib vein
      ctx.beginPath();
      ctx.moveTo(-l.len * 0.48, 0);
      ctx.lineTo(l.len * 0.48, 0);
      ctx.strokeStyle = l.veinShade;
      ctx.globalAlpha = l.alpha * 0.45;
      ctx.lineWidth = 0.8;
      ctx.stroke();

      ctx.restore();
    };

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < leaves.length; i++) {
        const l = leaves[i];
        l.swayPhase += l.swaySpeed;
        l.x += l.vx + Math.sin(l.swayPhase) * 0.65;
        l.y += l.vy;
        l.rot += l.rotSpeed;
        l.tilt += l.tiltSpeed;

        if (
          l.y > canvas.height + 40 ||
          l.x < -80 ||
          l.x > canvas.width + 80
        ) {
          leaves[i] = spawnLeaf(false);
        } else {
          drawLeaf(l);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none z-[5]"
    />
  );
};
