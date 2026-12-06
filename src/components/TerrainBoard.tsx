import React, { useEffect, useRef, useState } from 'react';
import { Piece, PieceColor, Position } from '../engine/xiangqiTypes';
import { COLS, ROWS } from '../engine/xiangqiRules';
import { ChessPiece3D } from './ChessPiece3D';

export interface DirectSlideMove {
  piece: Piece;
  from: Position;
  to: Position;
  arrived: boolean;
}

interface TerrainBoardProps {
  board: BoardType;
  turn: PieceColor;
  selectedPos: Position | null;
  legalTargets: { row: number; col: number; violatesRepetition: boolean }[];
  lastMove: { from: Position; to: Position } | null;
  checkedColor: PieceColor | null;
  slidingMove: DirectSlideMove | null;
  onSquareClick: (row: number, col: number) => void;
  disabled?: boolean;
}

type BoardType = (Piece | null)[][];

const GRID_X = (col: number) => 50 + col * 100;
const GRID_Y = (row: number) => 50 + row * 100;

export const TerrainBoard: React.FC<TerrainBoardProps> = ({
  board,
  selectedPos,
  legalTargets,
  lastMove,
  checkedColor,
  slidingMove,
  onSquareClick,
  disabled = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [boardSize, setBoardSize] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      const availW = Math.max(200, rect.width);
      const availH = Math.max(220, rect.height);
      const w = Math.floor(Math.min(availW, availH * 0.9));
      const h = Math.floor(w / 0.9);
      setBoardSize({ w, h });
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    window.addEventListener('resize', updateSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  const renderCrossMarker = (row: number, col: number) => {
    const x = GRID_X(col);
    const y = GRID_Y(row);
    const gap = 8;
    const len = 14;
    const segs: string[] = [];
    if (col > 0) {
      segs.push(`M ${x - gap - len} ${y - gap} L ${x - gap} ${y - gap} L ${x - gap} ${y - gap - len}`);
      segs.push(`M ${x - gap - len} ${y + gap} L ${x - gap} ${y + gap} L ${x - gap} ${y + gap + len}`);
    }
    if (col < 8) {
      segs.push(`M ${x + gap + len} ${y - gap} L ${x + gap} ${y - gap} L ${x + gap} ${y - gap - len}`);
      segs.push(`M ${x + gap + len} ${y + gap} L ${x + gap} ${y + gap} L ${x + gap} ${y + gap + len}`);
    }
    return segs.map((d, i) => (
      <path
        key={`mk-${row}-${col}-${i}`}
        d={d}
        fill="none"
        stroke="#4b240b"
        strokeWidth="2.4"
      />
    ));
  };

  const markerCoords: [number, number][] = [
    [2, 1], [2, 7],
    [3, 0], [3, 2], [3, 4], [3, 6], [3, 8],
    [6, 0], [6, 2], [6, 4], [6, 6], [6, 8],
    [7, 1], [7, 7],
  ];

  const animPos = slidingMove
    ? slidingMove.arrived
      ? slidingMove.to
      : slidingMove.from
    : null;

  return (
    <div ref={containerRef} className="relative h-full w-full flex items-center justify-center">
      {/* Classic Zing Cờ Tướng 3D Raised Rosewood Frame & Sculpted Corner Caps */}
      <div
        className="relative rounded-xl p-[3.2%] shrink-0 transition-shadow"
        style={{
          width: boardSize ? `${boardSize.w}px` : '100%',
          height: boardSize ? `${boardSize.h}px` : '100%',
          maxWidth: '100%',
          maxHeight: '100%',
          aspectRatio: '9 / 10',
          background:
            'linear-gradient(145deg, #b56c36 0%, #7d4018 28%, #52240a 72%, #311204 100%)',
          boxShadow:
            '0 24px 60px rgba(0,0,0,0.62), inset 0 2px 4px rgba(255,224,178,0.52), inset 0 -5px 8px rgba(0,0,0,0.7)',
          border: '2.5px solid #914e1f',
        }}
      >
        {/* Sculpted Raised Wooden Corner Molding Plates + Brass Rivets ("viền gỗ các góc") */}
        <div
          className="pointer-events-none absolute top-0 left-0 w-7 h-7 sm:w-9 sm:h-9 rounded-tl-xl border-r-2 border-b-2 border-amber-950/70"
          style={{
            background: 'linear-gradient(135deg, #c98146 0%, #6b3412 100%)',
            boxShadow: 'inset 1px 1px 2px rgba(255,230,190,0.55)',
          }}
        >
          <span className="absolute top-1.5 left-1.5 w-2 h-2 rounded-full bg-amber-300/85 border border-amber-900 shadow-sm" />
        </div>
        <div
          className="pointer-events-none absolute top-0 right-0 w-7 h-7 sm:w-9 sm:h-9 rounded-tr-xl border-l-2 border-b-2 border-amber-950/70"
          style={{
            background: 'linear-gradient(225deg, #c98146 0%, #6b3412 100%)',
            boxShadow: 'inset -1px 1px 2px rgba(255,230,190,0.55)',
          }}
        >
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-300/85 border border-amber-900 shadow-sm" />
        </div>
        <div
          className="pointer-events-none absolute bottom-0 left-0 w-7 h-7 sm:w-9 sm:h-9 rounded-bl-xl border-r-2 border-t-2 border-amber-950/70"
          style={{
            background: 'linear-gradient(45deg, #c98146 0%, #6b3412 100%)',
            boxShadow: 'inset 1px -1px 2px rgba(255,230,190,0.45)',
          }}
        >
          <span className="absolute bottom-1.5 left-1.5 w-2 h-2 rounded-full bg-amber-300/85 border border-amber-900 shadow-sm" />
        </div>
        <div
          className="pointer-events-none absolute bottom-0 right-0 w-7 h-7 sm:w-9 sm:h-9 rounded-br-xl border-l-2 border-t-2 border-amber-950/70"
          style={{
            background: 'linear-gradient(315deg, #c98146 0%, #6b3412 100%)',
            boxShadow: 'inset -1px -1px 2px rgba(255,230,190,0.45)',
          }}
        >
          <span className="absolute bottom-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-300/85 border border-amber-900 shadow-sm" />
        </div>

        {/* Inner Raised Lip + Warm Zing Honey-Oak Wood Surface */}
        <div
          className="relative w-full h-full rounded-md overflow-hidden"
          style={{
            background:
              'linear-gradient(160deg, #ecc589 0%, #dfb06c 42%, #cf984f 78%, #bd843d 100%)',
            boxShadow:
              'inset 0 2px 6px rgba(255,244,214,0.7), inset 0 -3px 8px rgba(60,25,5,0.42), 0 0 0 2.5px #3f1c08',
          }}
        >
          <svg
            viewBox="0 0 900 1000"
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            <defs>
              <filter id="wood-grain" x="0%" y="0%" width="100%" height="100%">
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.012 0.1"
                  numOctaves="3"
                  seed="7"
                  result="noise"
                />
                <feColorMatrix
                  type="matrix"
                  values="0 0 0 0 0.42  0 0 0 0 0.21  0 0 0 0 0.07  0 0 0 0.13 0"
                />
              </filter>

              <filter id="wood-emboss" x="-10%" y="-10%" width="120%" height="120%">
                <feDropShadow dx="0" dy="1.4" stdDeviation="0.4" floodColor="#fff5dc" floodOpacity="0.6" />
                <feDropShadow dx="0" dy="-0.9" stdDeviation="0.3" floodColor="#2b1204" floodOpacity="0.35" />
              </filter>
            </defs>

            <rect x="0" y="0" width="900" height="1000" filter="url(#wood-grain)" opacity="0.85" />

            {/* Outer Board Frame Lines */}
            <rect
              x="38"
              y="38"
              width="824"
              height="924"
              rx="3"
              fill="none"
              stroke="#4d240b"
              strokeWidth="6"
              filter="url(#wood-emboss)"
            />

            {/* Clean Natural River Boundary (NO text characters inside river as requested) */}
            <rect
              x="51"
              y="452"
              width="798"
              height="96"
              fill="rgba(120, 62, 22, 0.07)"
            />

            {/* Crisp Grid Lines & Palace Diagonals */}
            <g filter="url(#wood-emboss)" stroke="#4a230a" strokeWidth="3.2" strokeLinecap="round">
              {Array.from({ length: ROWS }, (_, r) => (
                <line key={`hr-${r}`} x1={GRID_X(0)} y1={GRID_Y(r)} x2={GRID_X(8)} y2={GRID_Y(r)} />
              ))}
              {Array.from({ length: COLS }, (_, c) =>
                c === 0 || c === 8 ? (
                  <line key={`vf-${c}`} x1={GRID_X(c)} y1={GRID_Y(0)} x2={GRID_X(c)} y2={GRID_Y(9)} />
                ) : (
                  <g key={`vs-${c}`}>
                    <line x1={GRID_X(c)} y1={GRID_Y(0)} x2={GRID_X(c)} y2={GRID_Y(4)} />
                    <line x1={GRID_X(c)} y1={GRID_Y(5)} x2={GRID_X(c)} y2={GRID_Y(9)} />
                  </g>
                )
              )}
              <line x1={GRID_X(3)} y1={GRID_Y(0)} x2={GRID_X(5)} y2={GRID_Y(2)} />
              <line x1={GRID_X(5)} y1={GRID_Y(0)} x2={GRID_X(3)} y2={GRID_Y(2)} />
              <line x1={GRID_X(3)} y1={GRID_Y(7)} x2={GRID_X(5)} y2={GRID_Y(9)} />
              <line x1={GRID_X(5)} y1={GRID_Y(7)} x2={GRID_X(3)} y2={GRID_Y(9)} />
            </g>

            <g filter="url(#wood-emboss)">
              {markerCoords.map(([r, c]) => renderCrossMarker(r, c))}
            </g>

            {lastMove && (
              <g>
                <rect
                  x={GRID_X(lastMove.from.col) - 42}
                  y={GRID_Y(lastMove.from.row) - 42}
                  width="84"
                  height="84"
                  rx="12"
                  fill="rgba(217, 119, 6, 0.14)"
                  stroke="rgba(180, 83, 9, 0.72)"
                  strokeWidth="2.8"
                  strokeDasharray="8 5"
                />
                <rect
                  x={GRID_X(lastMove.to.col) - 42}
                  y={GRID_Y(lastMove.to.row) - 42}
                  width="84"
                  height="84"
                  rx="12"
                  fill="rgba(245, 158, 11, 0.2)"
                  stroke="rgba(180, 83, 9, 0.9)"
                  strokeWidth="3.2"
                />
              </g>
            )}
          </svg>

          {/* Interactive 9x10 Grid Cells & 3D Pieces */}
          <div className="absolute inset-0 grid grid-cols-9 grid-rows-10 z-10">
            {Array.from({ length: ROWS }, (_, r) =>
              Array.from({ length: COLS }, (_, c) => {
                const piece = board[r][c];
                const isSelected = selectedPos?.row === r && selectedPos?.col === c;
                const legalTarget = legalTargets.find((t) => t.row === r && t.col === c);
                const isHiddenForSlide =
                  slidingMove && slidingMove.from.row === r && slidingMove.from.col === c;
                const isCheckedKing =
                  piece && piece.type === 'K' && checkedColor === piece.color;

                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    disabled={disabled}
                    onClick={() => onSquareClick(r, c)}
                    aria-label={`Hàng ${r + 1} Cột ${c + 1}${piece ? ` - ${piece.type}` : ''}`}
                    className="relative flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer group"
                  >
                    {isCheckedKing && (
                      <span className="absolute inset-[7%] rounded-full animate-check-pulse pointer-events-none" />
                    )}

                    {legalTarget && !legalTarget.violatesRepetition && (
                      <span
                        className={`absolute pointer-events-none z-20 transition-transform duration-150 group-hover:scale-125 ${
                          piece
                            ? 'inset-[4%] rounded-full border-[3.5px] border-rose-600 bg-rose-500/20 shadow-[0_0_12px_rgba(225,29,72,0.8)]'
                            : 'w-[30%] h-[30%] rounded-full bg-emerald-700/85 shadow-[0_2px_6px_rgba(0,0,0,0.45)] ring-2 ring-emerald-200/80'
                        }`}
                      />
                    )}

                    {legalTarget && legalTarget.violatesRepetition && (
                      <span
                        title="Cấm đi nước trùng lặp / trường chiếu"
                        className="absolute w-[34%] h-[34%] rounded-full border-2 border-red-600 bg-red-950/80 text-red-200 text-[10px] font-bold flex items-center justify-center pointer-events-none z-20"
                      >
                        ✕
                      </span>
                    )}

                    {piece && !isHiddenForSlide && (
                      <ChessPiece3D
                        type={piece.type}
                        color={piece.color}
                        selected={isSelected}
                        inCheck={Boolean(isCheckedKing)}
                        className="w-[92%] max-h-[92%] z-10"
                      />
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Direct Smooth Slide Animation Layer */}
          {slidingMove && animPos && (
            <div
              className="absolute z-30 pointer-events-none transition-all duration-180 ease-out flex items-center justify-center"
              style={{
                width: `${100 / COLS}%`,
                height: `${100 / ROWS}%`,
                left: `${(animPos.col / COLS) * 100}%`,
                top: `${(animPos.row / ROWS) * 100}%`,
              }}
            >
              <ChessPiece3D
                type={slidingMove.piece.type}
                color={slidingMove.piece.color}
                selected={true}
                className="w-[94%] max-h-[94%]"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
