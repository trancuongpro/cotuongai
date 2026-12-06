import React, { useEffect, useState } from 'react';
import {
  Volume2,
  VolumeX,
  Undo2,
  RotateCcw,
  LogOut,
  Clock,
  ShieldAlert,
  Sun,
  Moon,
} from 'lucide-react';
import {
  HistoryEntry,
  PieceColor,
  PlayerInfo,
} from '../engine/xiangqiTypes';

export function formatDurationMs(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const DeviceSystemClock: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const timeStr = new Intl.DateTimeFormat('vi-VN', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(now);

  const dateStr = new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(now);

  if (compact) {
    return (
      <div className="flex items-center gap-1 text-[11px] font-mono-nums text-stone-800 dark:text-amber-200 whitespace-nowrap">
        <Clock className="w-3 h-3 text-amber-700 dark:text-amber-400 shrink-0" />
        <span>{timeStr}</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-end text-right pointer-events-none select-none">
      <div className="flex items-center gap-1 text-xs lg:text-sm font-mono-nums text-stone-900 dark:text-amber-200 font-semibold">
        <Clock className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
        <span>{timeStr}</span>
      </div>
      <div className="text-[10px] font-mono-nums text-stone-600 dark:text-stone-400">
        {dateStr}
      </div>
    </div>
  );
};

interface LeftPanelProps {
  redPlayer: PlayerInfo;
  blackPlayer: PlayerInfo;
  turn: PieceColor;
  redTurnMs: number;
  blackTurnMs: number;
  botThinkingRemainSec: number | null;
  botStrategyNote: string | null;
  checkedColor: PieceColor | null;
  history: HistoryEntry[];
}

export const LeftBattlePanel: React.FC<LeftPanelProps> = ({
  redPlayer,
  blackPlayer,
  turn,
  redTurnMs,
  blackTurnMs,
  botThinkingRemainSec,
  botStrategyNote,
  checkedColor,
  history,
}) => {
  const renderPlayerBlock = (player: PlayerInfo, turnMs: number) => {
    const isActive = turn === player.color;
    const isRed = player.color === 'red';
    const isChecked = checkedColor === player.color;

    return (
      <div
        className={`rounded-lg px-2.5 py-2.5 border transition-colors ${
          isActive
            ? isRed
              ? 'bg-rose-50 dark:bg-rose-950/55 border-rose-500 dark:border-rose-500/75'
              : 'bg-amber-50 dark:bg-zinc-800/85 border-amber-600 dark:border-amber-500/75'
            : 'bg-white/85 dark:bg-[#121318]/85 border-stone-300 dark:border-zinc-800'
        }`}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="text-[10px] font-medium text-stone-600 dark:text-stone-400">
            {isRed ? 'Cờ Đỏ · Tiên Thủ' : 'Cờ Đen · Hậu Thủ'}
          </span>
          {isChecked && (
            <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-rose-600 dark:text-rose-400">
              <ShieldAlert className="w-3 h-3" />
              Chiếu
            </span>
          )}
        </div>

        {/* Active Turn Name Blinks */}
        <div
          className={`mt-0.5 font-display text-base lg:text-lg font-bold truncate ${
            isRed
              ? 'text-rose-700 dark:text-rose-300'
              : 'text-stone-900 dark:text-amber-100'
          } ${isActive ? 'animate-turn-blink' : 'opacity-75'}`}
          title={player.name}
        >
          {player.name}
        </div>

        {/* Thinking Timers */}
        <div className="mt-1.5 grid grid-cols-2 gap-1.5 pt-1.5 border-t border-stone-200 dark:border-white/10">
          <div>
            <div className="text-[9px] text-stone-500 dark:text-stone-400">Lượt này</div>
            <div className="font-mono-nums text-xs font-semibold text-amber-700 dark:text-amber-300">
              {formatDurationMs(turnMs)}
            </div>
          </div>
          <div>
            <div className="text-[9px] text-stone-500 dark:text-stone-400">Tổng giờ</div>
            <div className="font-mono-nums text-xs font-semibold text-stone-800 dark:text-stone-200">
              {formatDurationMs(player.totalThinkMs + (isActive ? turnMs : 0))}
            </div>
          </div>
        </div>

        {player.isBot && isActive && botThinkingRemainSec !== null && (
          <div className="mt-1.5 text-[10px] text-amber-700 dark:text-amber-300 font-medium">
            Đang tính nước... ({botThinkingRemainSec.toFixed(0)}s)
          </div>
        )}
      </div>
    );
  };

  return (
    <aside className="hidden md:flex flex-col justify-between h-full w-44 lg:w-52 shrink-0 py-2.5 pl-2.5 pr-1.5 gap-2 overflow-hidden">
      {renderPlayerBlock(blackPlayer, blackTurnMs)}

      {/* Compact Move History */}
      <div className="flex-1 min-h-0 flex flex-col rounded-lg border border-stone-300 dark:border-zinc-800 bg-white/85 dark:bg-[#101116]/85 px-2.5 py-2 overflow-hidden">
        <div className="flex items-center justify-between text-[11px] font-semibold text-amber-800 dark:text-amber-300 pb-1 border-b border-stone-200 dark:border-zinc-800">
          <span>Biên Bản</span>
          <span className="font-mono-nums text-stone-600 dark:text-stone-400">
            {history.length}
          </span>
        </div>

        {botStrategyNote && (
          <div
            className="mt-1 text-[10px] text-amber-700 dark:text-amber-200 truncate"
            title={botStrategyNote}
          >
            {botStrategyNote}
          </div>
        )}

        <div className="mt-1 flex-1 min-h-0 overflow-y-auto thin-scroll space-y-0.5 pr-0.5">
          {history.length === 0 ? (
            <div className="text-[11px] text-stone-500 pt-1">
              Đỏ đi trước.
            </div>
          ) : (
            history.map((h, i) => (
              <div
                key={i}
                className="flex items-center justify-between text-[11px] py-0.5 border-b border-stone-200/60 dark:border-white/[0.04]"
              >
                <span className="font-mono-nums text-stone-500 w-5">{i + 1}.</span>
                <span
                  className={
                    h.turnBefore === 'red'
                      ? 'text-rose-700 dark:text-rose-300 font-medium'
                      : 'text-stone-800 dark:text-stone-200 font-medium'
                  }
                >
                  {h.turnBefore === 'red' ? 'Đỏ' : 'Đen'}
                </span>
                <span className="font-mono-nums text-amber-800 dark:text-amber-200 font-medium">
                  {h.move.notation}
                  {h.move.isCheck ? ' +' : ''}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {renderPlayerBlock(redPlayer, redTurnMs)}
    </aside>
  );
};

interface RightPanelProps {
  redPlayer: PlayerInfo;
  blackPlayer: PlayerInfo;
  muted: boolean;
  onToggleMute: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onRequestUndo: (color: PieceColor) => void;
  onNewGame: () => void;
  onExit: () => void;
  canUndo: boolean;
  isBusy: boolean;
}

export const RightBattlePanel: React.FC<RightPanelProps> = ({
  redPlayer,
  blackPlayer,
  muted,
  onToggleMute,
  theme,
  onToggleTheme,
  onRequestUndo,
  onNewGame,
  onExit,
  canUndo,
  isBusy,
}) => {
  return (
    <aside className="hidden md:flex flex-col justify-between h-full w-44 lg:w-52 shrink-0 py-2.5 pr-2.5 pl-1.5 gap-2 overflow-hidden">
      {/* Top-Right: Sound Mute & Device System Clock + Centered Neon "Trần Cường DEV" */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-1.5">
          <button
            type="button"
            onClick={onToggleMute}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/90 dark:bg-[#15171e]/90 hover:bg-stone-100 dark:hover:bg-zinc-800 border border-stone-300 dark:border-amber-700/50 text-[11px] font-medium text-stone-800 dark:text-amber-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          >
            {muted ? (
              <VolumeX className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300" />
            )}
            <span>{muted ? 'Tắt Tiếng' : 'Âm Thanh'}</span>
          </button>

          <DeviceSystemClock />
        </div>

        {/* Centered Neon "Trần Cường DEV" directly under Sound Mute & System Clock */}
        <div className="w-full text-center py-0.5">
          <span className="font-display text-sm lg:text-base font-bold tracking-wider animate-neon-dev">
            Trần Cường DEV
          </span>
        </div>
      </div>

      {/* Undo Controls ("Xin Đi Lại" — 1 nước duy nhất mỗi bên, cần đối phương đồng ý) */}
      <div className="flex flex-col gap-2">
        <div className="rounded-lg border border-stone-300 dark:border-zinc-800 bg-white/85 dark:bg-[#101116]/85 p-2.5 space-y-2">
          <div className="text-[11px] font-semibold text-amber-800 dark:text-amber-200">
            Xin Đi Lại (1 nước)
          </div>

          <button
            type="button"
            disabled={!canUndo || isBusy || blackPlayer.undoRemaining <= 0 || blackPlayer.isBot}
            onClick={() => onRequestUndo('black')}
            className="w-full flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-lg border border-stone-300 dark:border-zinc-700 bg-stone-100 dark:bg-zinc-900/90 hover:bg-stone-200 dark:hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed text-[11px] font-medium text-stone-800 dark:text-stone-100 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-1 truncate">
              <Undo2 className="w-3.5 h-3.5 text-stone-600 dark:text-stone-300 shrink-0" />
              <span className="truncate">Đen: Xin Đi Lại</span>
            </span>
            <span className="font-mono-nums text-amber-700 dark:text-amber-300 font-semibold shrink-0">
              {blackPlayer.undoRemaining}/1
            </span>
          </button>

          <button
            type="button"
            disabled={!canUndo || isBusy || redPlayer.undoRemaining <= 0}
            onClick={() => onRequestUndo('red')}
            className="w-full flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-lg border border-rose-300 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 disabled:opacity-40 disabled:cursor-not-allowed text-[11px] font-medium text-rose-800 dark:text-rose-100 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-1 truncate">
              <Undo2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-300 shrink-0" />
              <span className="truncate">Đỏ: Xin Đi Lại</span>
            </span>
            <span className="font-mono-nums text-amber-700 dark:text-amber-300 font-semibold shrink-0">
              {redPlayer.undoRemaining}/1
            </span>
          </button>
        </div>
      </div>

      {/* Bottom Match Actions: Light/Dark Mode toggle directly ABOVE "Chơi Ván Mới" */}
      <div className="flex flex-col gap-1.5">
        <button
          type="button"
          onClick={onToggleTheme}
          className="w-full inline-flex items-center justify-between gap-1.5 px-3 py-2 rounded-lg bg-white/95 dark:bg-zinc-900/95 hover:bg-stone-100 dark:hover:bg-zinc-800 border border-stone-300 dark:border-amber-700/60 text-stone-800 dark:text-amber-100 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5">
            {theme === 'dark' ? (
              <Sun className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-stone-700" />
            )}
            <span>Chế Độ: {theme === 'dark' ? 'Tối' : 'Sáng'}</span>
          </span>
          <span className="text-[10px] font-medium text-amber-700 dark:text-amber-300">
            {theme === 'dark' ? 'Sáng' : 'Tối'}
          </span>
        </button>

        <button
          type="button"
          onClick={onNewGame}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-amber-700 hover:bg-amber-600 text-amber-50 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer shadow-sm"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Chơi Ván Mới</span>
        </button>

        <button
          type="button"
          onClick={onExit}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/90 dark:bg-zinc-900/90 hover:bg-stone-100 dark:hover:bg-zinc-800 border border-stone-300 dark:border-zinc-700 text-stone-700 dark:text-stone-300 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Thoát Ra Sảnh</span>
        </button>
      </div>
    </aside>
  );
};
