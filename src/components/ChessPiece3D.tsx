import React from 'react';
import { PIECE_HANZI, PieceColor, PieceType } from '../engine/xiangqiTypes';

interface ChessPiece3DProps {
  type: PieceType;
  color: PieceColor;
  selected?: boolean;
  inCheck?: boolean;
  className?: string;
}

export const ChessPiece3D: React.FC<ChessPiece3DProps> = ({
  type,
  color,
  selected = false,
  inCheck = false,
  className = '',
}) => {
  const isRed = color === 'red';
  const hanzi = PIECE_HANZI[color][type];
  const uid = `${color}-${type}`;

  const inkColor = isRed ? '#b81414' : '#18120c';
  const bevelLight = '#f9dfb2';
  const ringDark = '#8d5924';
  const ringHighlight = '#fbe3b7';

  return (
    <div
      className={`relative aspect-square flex items-center justify-center select-none pointer-events-none transition-transform duration-150 ${
        selected ? '-translate-y-1.5 scale-108' : ''
      } ${className}`}
    >
      {/* Rotating Luminous Orbit Light Ring when selected */}
      {selected && (
        <div
          className="animate-spin-ring absolute -inset-[6%] rounded-full pointer-events-none"
          style={{
            background:
              'conic-gradient(from 0deg, transparent 0deg, transparent 200deg, rgba(251, 191, 36, 0.92) 300deg, #ffffff 348deg, transparent 360deg)',
            WebkitMask:
              'radial-gradient(farthest-side, transparent calc(100% - 3.5px), #000 calc(100% - 2.5px))',
            mask:
              'radial-gradient(farthest-side, transparent calc(100% - 3.5px), #000 calc(100% - 2.5px))',
            filter: 'drop-shadow(0 0 7px rgba(250, 204, 21, 0.95))',
          }}
        />
      )}

      {/* Pure SVG 3D Carved Boxwood Piece matching natural wooden aesthetic — scales proportionally on all screens (zero text overflow on iOS/Android) */}
      <svg
        viewBox="0 0 100 106"
        className="w-full h-full overflow-visible"
      >
        <defs>
          {/* Cast shadow onto wooden board */}
          <radialGradient id={`shadow-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="55%" stopColor="rgba(25, 10, 0, 0.52)" />
            <stop offset="100%" stopColor="rgba(25, 10, 0, 0)" />
          </radialGradient>

          {/* 3D Turned Wood Side Wall */}
          <linearGradient id={`side-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#8b5522" />
            <stop offset="28%" stopColor="#c48a47" />
            <stop offset="55%" stopColor="#a66d32" />
            <stop offset="85%" stopColor="#724117" />
            <stop offset="100%" stopColor="#5a310e" />
          </linearGradient>

          {/* Top Domed Boxwood Face */}
          <radialGradient id={`face-${uid}`} cx="38%" cy="32%" r="66%">
            <stop offset="0%" stopColor="#fae0ad" />
            <stop offset="52%" stopColor="#ecc27f" />
            <stop offset="85%" stopColor="#d59e53" />
            <stop offset="100%" stopColor="#b97f37" />
          </radialGradient>

          {/* Subtle horizontal wood grain texture on piece face */}
          <pattern id={`grain-${uid}`} width="20" height="8" patternUnits="userSpaceOnUse">
            <path
              d="M0 2 Q10 3.5 20 2 M0 6 Q10 4.5 20 6"
              fill="none"
              stroke="rgba(120, 65, 15, 0.08)"
              strokeWidth="0.7"
            />
          </pattern>
        </defs>

        {/* Ground Shadow */}
        <ellipse
          cx="50"
          cy={selected ? '59' : '56.5'}
          rx={selected ? '45' : '44'}
          ry={selected ? '44' : '43'}
          fill={`url(#shadow-${uid})`}
        />

        {/* 3D Extruded Cylindrical Wooden Base Thickness */}
        <ellipse cx="50" cy="54.5" rx="43.5" ry="43.5" fill={`url(#side-${uid})`} />

        {/* Outer Wooden Chamfer Rim */}
        <circle
          cx="50"
          cy="48.5"
          r="43.5"
          fill={`url(#face-${uid})`}
          stroke={selected ? '#fde047' : inCheck ? '#ef4444' : '#9c6328'}
          strokeWidth={selected || inCheck ? '2.4' : '1.4'}
        />

        {/* Wood Grain Overlay */}
        <circle cx="50" cy="48.5" r="42" fill={`url(#grain-${uid})`} />

        {/* Top Specular Rim Bevel Highlight */}
        <circle
          cx="50"
          cy="48.5"
          r="41.2"
          fill="none"
          stroke="rgba(255, 244, 214, 0.52)"
          strokeWidth="1.1"
        />

        {/* Single Natural Carved Inner Groove Ring (matching reference photo) */}
        <circle
          cx="50"
          cy="49.2"
          r="35.5"
          fill="none"
          stroke={ringHighlight}
          strokeWidth="1.2"
          opacity="0.7"
        />
        <circle
          cx="50"
          cy="48.3"
          r="35.5"
          fill="none"
          stroke={ringDark}
          strokeWidth="1.35"
          opacity="0.75"
        />

        {/* Subtle Engraved Wood Highlight below Calligraphy */}
        <text
          x="50"
          y="50.4"
          textAnchor="middle"
          dominantBaseline="central"
          fill={bevelLight}
          fontSize="44"
          fontWeight="600"
          opacity="0.75"
          style={{
            fontFamily: '"STKaiti", "KaiTi", "BiauKai", "DFKai-SB", "PingFang SC", Georgia, serif',
          }}
        >
          {hanzi}
        </text>

        {/* Crisp, Balanced Traditional Hanzi Calligraphy (never overflows circle on any device) */}
        <text
          x="50"
          y="49.2"
          textAnchor="middle"
          dominantBaseline="central"
          fill={inkColor}
          fontSize="44"
          fontWeight="600"
          style={{
            fontFamily: '"STKaiti", "KaiTi", "BiauKai", "DFKai-SB", "PingFang SC", Georgia, serif',
          }}
        >
          {hanzi}
        </text>
      </svg>
    </div>
  );
};
