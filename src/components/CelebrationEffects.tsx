import React, { useEffect, useRef } from 'react';
import { VictoryInfo } from '../engine/xiangqiTypes';
import { soundEngine } from '../audio/soundEngine';

interface CelebrationEffectsProps {
  victory: VictoryInfo;
  onNewGame: () => void;
  onExit: () => void;
}

interface Rocket {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  targetY: number;
  hue: number;
  trail: { x: number; y: number; z: number }[];
}

interface Spark3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  hue: number;
  alpha: number;
  decay: number;
  size: number;
}

type FlowerKind = 'peach' | 'apricot' | 'lotus' | 'plum' | 'chrysanthemum' | 'bamboo';

interface FallingFlower {
  x: number;
  y: number;
  vy: number;
  vx: number;
  swayPhase: number;
  swaySpeed: number;
  rot: number;
  rotSpeed: number;
  tilt: number;
  tiltSpeed: number;
  size: number;
  kind: FlowerKind;
}

const FLOWER_KINDS: FlowerKind[] = [
  'peach',
  'apricot',
  'lotus',
  'plum',
  'chrysanthemum',
  'bamboo',
];

export const CelebrationEffects: React.FC<CelebrationEffectsProps> = ({
  victory,
  onNewGame,
  onExit,
}) => {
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

    const rockets: Rocket[] = [];
    const sparks: Spark3D[] = [];
    const flowers: FallingFlower[] = Array.from({ length: 68 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight - window.innerHeight,
      vy: 1.1 + Math.random() * 1.9,
      vx: (Math.random() - 0.5) * 0.7,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 0.015 + Math.random() * 0.025,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.04,
      tilt: Math.random() * Math.PI,
      tiltSpeed: 0.02 + Math.random() * 0.03,
      size: 7 + Math.random() * 9,
      kind: FLOWER_KINDS[Math.floor(Math.random() * FLOWER_KINDS.length)],
    }));

    const launchRocket = () => {
      const w = canvas.width;
      const h = canvas.height;
      rockets.push({
        x: (Math.random() - 0.5) * w * 0.75,
        y: h * 0.55,
        z: (Math.random() - 0.5) * 320,
        vx: (Math.random() - 0.5) * 2.2,
        vy: -(11 + Math.random() * 4.5),
        vz: (Math.random() - 0.5) * 1.6,
        targetY: -h * (0.12 + Math.random() * 0.25),
        hue: [12, 38, 48, 340, 195, 285][Math.floor(Math.random() * 6)],
        trail: [],
      });
    };

    const explodeRocket = (r: Rocket) => {
      soundEngine.playFireworkPopSfx();
      const count = 88;
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = 2.8 + Math.random() * 5.2;
        sparks.push({
          x: r.x,
          y: r.y,
          z: r.z,
          vx: Math.sin(phi) * Math.cos(theta) * speed,
          vy: Math.cos(phi) * speed,
          vz: Math.sin(phi) * Math.sin(theta) * speed,
          hue: (r.hue + (Math.random() - 0.5) * 28 + 360) % 360,
          alpha: 1,
          decay: 0.011 + Math.random() * 0.009,
          size: 2.2 + Math.random() * 2.4,
        });
      }
    };

    const focal = 620;
    const project = (x: number, y: number, z: number) => {
      const denom = Math.max(120, focal + z);
      const scale = focal / denom;
      return {
        sx: canvas.width / 2 + x * scale,
        sy: canvas.height / 2 + y * scale,
        scale,
      };
    };

    const drawFlower = (f: FallingFlower) => {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.scale(1, 0.45 + Math.abs(Math.cos(f.tilt)) * 0.55);

      const s = f.size;
      if (f.kind === 'peach' || f.kind === 'apricot' || f.kind === 'plum') {
        const petalColor =
          f.kind === 'peach' ? '#fb7185' : f.kind === 'apricot' ? '#facc15' : '#f8fafc';
        const centerColor = f.kind === 'plum' ? '#f43f5e' : '#b45309';
        ctx.fillStyle = petalColor;
        for (let p = 0; p < 5; p++) {
          ctx.save();
          ctx.rotate((p * Math.PI * 2) / 5);
          ctx.beginPath();
          ctx.ellipse(0, -s * 0.55, s * 0.34, s * 0.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = centerColor;
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.22, 0, Math.PI * 2);
        ctx.fill();
      } else if (f.kind === 'lotus') {
        ctx.fillStyle = '#f472b6';
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.quadraticCurveTo(s * 0.7, -s * 0.2, 0, s * 0.7);
        ctx.quadraticCurveTo(-s * 0.7, -s * 0.2, 0, -s);
        ctx.fill();
      } else if (f.kind === 'chrysanthemum') {
        ctx.fillStyle = '#fbbf24';
        for (let p = 0; p < 8; p++) {
          ctx.save();
          ctx.rotate((p * Math.PI) / 4);
          ctx.beginPath();
          ctx.ellipse(0, -s * 0.5, s * 0.16, s * 0.48, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else {
        ctx.fillStyle = '#34d399';
        ctx.beginPath();
        ctx.ellipse(0, 0, s * 0.25, s * 0.85, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    launchRocket();
    setTimeout(launchRocket, 350);
    setTimeout(launchRocket, 750);

    let tick = 0;
    let rafId = 0;

    const frame = () => {
      tick++;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (tick % 44 === 0 && rockets.length < 5) {
        launchRocket();
      }

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y, z: r.z });
        if (r.trail.length > 9) r.trail.shift();

        r.x += r.vx;
        r.y += r.vy;
        r.z += r.vz;
        r.vy += 0.14;

        for (let t = 0; t < r.trail.length; t++) {
          const pt = project(r.trail[t].x, r.trail[t].y, r.trail[t].z);
          ctx.fillStyle = `hsla(${r.hue}, 100%, 72%, ${(t + 1) / r.trail.length})`;
          ctx.beginPath();
          ctx.arc(pt.sx, pt.sy, Math.max(1, 2.8 * pt.scale), 0, Math.PI * 2);
          ctx.fill();
        }

        if (r.vy >= -1.2 || r.y <= r.targetY) {
          explodeRocket(r);
          rockets.splice(i, 1);
        }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.z += s.vz;
        s.vx *= 0.975;
        s.vy = s.vy * 0.975 + 0.08;
        s.vz *= 0.975;
        s.alpha -= s.decay;

        if (s.alpha <= 0) {
          sparks.splice(i, 1);
          continue;
        }

        const p = project(s.x, s.y, s.z);
        ctx.fillStyle = `hsla(${s.hue}, 100%, 66%, ${s.alpha})`;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, Math.max(0.8, s.size * p.scale), 0, Math.PI * 2);
        ctx.fill();
      }

      for (const f of flowers) {
        f.swayPhase += f.swaySpeed;
        f.x += f.vx + Math.sin(f.swayPhase) * 0.9;
        f.y += f.vy;
        f.rot += f.rotSpeed;
        f.tilt += f.tiltSpeed;

        if (f.y > canvas.height + 30) {
          f.y = -25;
          f.x = Math.random() * canvas.width;
        }
        drawFlower(f);
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const sideText = victory.winnerColor === 'red' ? 'Cờ Đỏ' : 'Cờ Đen';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px]">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      <div className="relative z-10 max-w-lg w-[92%] rounded-xl border-2 border-amber-600/80 bg-[#fcf8f0]/95 dark:bg-[#121318]/94 px-6 py-7 sm:px-8 sm:py-8 text-center shadow-[0_24px_90px_rgba(0,0,0,0.65)]">
        <div className="text-xs font-semibold tracking-[0.22em] text-amber-700 dark:text-amber-400 uppercase mb-2">
          Khải Hoàn Ca
        </div>

        <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900 dark:text-amber-100 leading-snug text-balance">
          Chúc Mừng{' '}
          <span
            className={
              victory.winnerColor === 'red'
                ? 'text-rose-700 dark:text-rose-400'
                : 'text-amber-700 dark:text-amber-300'
            }
          >
            {victory.winnerName}
          </span>{' '}
          chơi quân{' '}
          <span
            className={
              victory.winnerColor === 'red'
                ? 'text-rose-700 dark:text-rose-400'
                : 'text-stone-900 dark:text-slate-200'
            }
          >
            {sideText}
          </span>{' '}
          Đã Toàn Thắng
        </h2>

        <p className="mt-3 text-sm text-stone-700 dark:text-stone-300">
          {victory.reason} · Tổng số nước đi:{' '}
          <span className="font-mono-nums text-amber-700 dark:text-amber-300 font-semibold">
            {victory.totalMoves}
          </span>
        </p>

        <div className="mt-6 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={onNewGame}
            className="px-6 py-2.5 rounded-lg bg-gradient-to-b from-amber-500 to-amber-700 hover:from-amber-400 hover:to-amber-600 text-stone-950 font-semibold text-sm shadow-lg transition-transform active:scale-95 whitespace-nowrap cursor-pointer"
          >
            Chơi Ván Mới
          </button>
          <button
            type="button"
            onClick={onExit}
            className="px-6 py-2.5 rounded-lg bg-stone-200 dark:bg-zinc-800 hover:bg-stone-300 dark:hover:bg-zinc-700 text-stone-800 dark:text-stone-200 border border-stone-400 dark:border-zinc-600 font-medium text-sm transition-colors whitespace-nowrap cursor-pointer"
          >
            Thoát
          </button>
        </div>
      </div>
    </div>
  );
};
