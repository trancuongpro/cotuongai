import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX, Undo2, RotateCcw, LogOut, Sun, Moon } from 'lucide-react';
import {
  ANCIENT_BOT_NAMES,
  Board,
  GameMode,
  GameScreen,
  HistoryEntry,
  PieceColor,
  PlayerInfo,
  Position,
  UndoRequest,
  VictoryInfo,
} from './engine/xiangqiTypes';
import {
  applyMoveOnBoard,
  buildMoveObject,
  computeBoardHash,
  createInitialBoard,
  getAllCandidateMoves,
  getLegalMovesForPiece,
  isInCheck,
  RepetitionState,
} from './engine/xiangqiRules';
import { AISearchResult } from './engine/xiangqiAI';
import { soundEngine } from './audio/soundEngine';
import { DirectSlideMove, TerrainBoard } from './components/TerrainBoard';
import { CelebrationEffects } from './components/CelebrationEffects';
import { ModeScreens } from './components/ModeScreens';
import {
  DeviceSystemClock,
  formatDurationMs,
  LeftBattlePanel,
  RightBattlePanel,
} from './components/GamePanels';
import ancientWarBackdrop from './assets/images/ancient_war_backdrop_1796533434289.jpg';

function pickRandomBotName(): string {
  return ANCIENT_BOT_NAMES[Math.floor(Math.random() * ANCIENT_BOT_NAMES.length)];
}

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('menu');
  const [mode, setMode] = useState<GameMode>('bot');
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');

  const [board, setBoard] = useState<Board>(() => createInitialBoard());
  const [turn, setTurn] = useState<PieceColor>('red');
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [positionCounts, setPositionCounts] = useState<Record<string, number>>(() => {
    const init = createInitialBoard();
    return { [computeBoardHash(init, 'red')]: 1 };
  });

  const [redPlayer, setRedPlayer] = useState<PlayerInfo>({
    name: 'Kỳ Thủ Đỏ',
    color: 'red',
    isBot: false,
    undoRemaining: 1,
    totalThinkMs: 0,
  });
  const [blackPlayer, setBlackPlayer] = useState<PlayerInfo>({
    name: ANCIENT_BOT_NAMES[0],
    color: 'black',
    isBot: true,
    undoRemaining: 1,
    totalThinkMs: 0,
  });

  const [selectedPos, setSelectedPos] = useState<Position | null>(null);
  const [slidingMove, setSlidingMove] = useState<DirectSlideMove | null>(null);
  const [victory, setVictory] = useState<VictoryInfo | null>(null);
  const [undoRequest, setUndoRequest] = useState<UndoRequest | null>(null);
  const [confirmAction, setConfirmAction] = useState<'exit' | 'new-game' | null>(null);

  const [muted, setMuted] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [botStrategyNote, setBotStrategyNote] = useState<string | null>(null);
  const [botThinkingRemainSec, setBotThinkingRemainSec] = useState<number | null>(null);

  const [redTurnMs, setRedTurnMs] = useState(0);
  const [blackTurnMs, setBlackTurnMs] = useState(0);
  const turnStartRef = useRef<number>(Date.now());
  const workerPoolRef = useRef<Worker[]>([]);
  const aiRequestIdRef = useRef<number>(0);

  // Sync Light/Dark mode class onto <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // Start musiccotuong.mp3 immediately on page load without requiring user interaction;
  // if browser blocks initial autoplay, unlock seamlessly on first pointer/key event.
  useEffect(() => {
    soundEngine.startLoopingBgm();
    const unlockIfNeeded = () => {
      soundEngine.unlock();
    };
    window.addEventListener('pointerdown', unlockIfNeeded, { once: true });
    window.addEventListener('keydown', unlockIfNeeded, { once: true });
    window.addEventListener('touchstart', unlockIfNeeded, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockIfNeeded);
      window.removeEventListener('keydown', unlockIfNeeded);
      window.removeEventListener('touchstart', unlockIfNeeded);
    };
  }, []);

  const repetitionState: RepetitionState = useMemo(() => {
    const recentCheckHashes = history
      .slice(-10)
      .filter((h) => h.wasCheckAfter)
      .map((h) => h.hashAfter);
    return { positionCounts, recentCheckHashes };
  }, [positionCounts, history]);

  const checkedColor: PieceColor | null = useMemo(() => {
    if (isInCheck(board, 'red')) return 'red';
    if (isInCheck(board, 'black')) return 'black';
    return null;
  }, [board]);

  const legalTargets = useMemo(() => {
    if (!selectedPos || slidingMove || victory) return [];
    return getLegalMovesForPiece(board, selectedPos, turn, repetitionState).map((m) => ({
      row: m.to.row,
      col: m.to.col,
      violatesRepetition: m.violatesRepetition,
    }));
  }, [board, selectedPos, turn, repetitionState, slidingMove, victory]);

  const lastMove = useMemo(() => {
    if (history.length === 0) return null;
    const m = history[history.length - 1].move;
    return { from: m.from, to: m.to };
  }, [history]);

  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(id);
  }, [notice]);

  // Spawn multi-core Web Worker pool leveraging device hardwareConcurrency
  useEffect(() => {
    const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 2 : 2;
    const poolSize = Math.min(4, Math.max(2, cores));
    const pool = Array.from(
      { length: poolSize },
      () => new Worker(new URL('./engine/aiWorker.ts', import.meta.url), { type: 'module' })
    );
    workerPoolRef.current = pool;
    return () => {
      pool.forEach((w) => w.terminate());
      workerPoolRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (screen !== 'playing' || victory || slidingMove || undoRequest || confirmAction) return;
    turnStartRef.current = Date.now();
    const id = window.setInterval(() => {
      const elapsed = Date.now() - turnStartRef.current;
      if (turn === 'red') {
        setRedTurnMs(elapsed);
        setBlackTurnMs(0);
      } else {
        setBlackTurnMs(elapsed);
        setRedTurnMs(0);
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [screen, turn, victory, slidingMove, undoRequest, confirmAction]);

  const commitMove = useCallback(
    (from: Position, to: Position, spentMs: number) => {
      const moveObj = buildMoveObject(board, from, to);
      const nextBoard = applyMoveOnBoard(board, from, to);
      const nextTurn: PieceColor = turn === 'red' ? 'black' : 'red';
      const nextHash = computeBoardHash(nextBoard, nextTurn);

      const entry: HistoryEntry = {
        boardBefore: board,
        turnBefore: turn,
        move: moveObj,
        hashAfter: nextHash,
        wasCheckAfter: moveObj.isCheck,
        redTimeSpentMs: turn === 'red' ? spentMs : 0,
        blackTimeSpentMs: turn === 'black' ? spentMs : 0,
      };

      const nextHistory = [...history, entry];
      const nextCounts = {
        ...positionCounts,
        [nextHash]: (positionCounts[nextHash] ?? 0) + 1,
      };

      setBoard(nextBoard);
      setTurn(nextTurn);
      setHistory(nextHistory);
      setPositionCounts(nextCounts);
      setSelectedPos(null);
      setRedTurnMs(0);
      setBlackTurnMs(0);

      if (turn === 'red') {
        setRedPlayer((p) => ({ ...p, totalThinkMs: p.totalThinkMs + spentMs }));
      } else {
        setBlackPlayer((p) => ({ ...p, totalThinkMs: p.totalThinkMs + spentMs }));
      }

      if (moveObj.isCheck) {
        soundEngine.playCheckSfx();
      }

      const nextRep: RepetitionState = {
        positionCounts: nextCounts,
        recentCheckHashes: nextHistory
          .slice(-10)
          .filter((h) => h.wasCheckAfter)
          .map((h) => h.hashAfter),
      };
      const nextLegal = getAllCandidateMoves(nextBoard, nextTurn, nextRep).filter(
        (m) => !m.violatesRepetition
      );

      if (nextLegal.length === 0) {
        const winner = turn === 'red' ? redPlayer : blackPlayer;
        const reason = isInCheck(nextBoard, nextTurn)
          ? 'Tuyệt Sát Chiếu Bí'
          : 'Khốn Đốn Hết Nước Đi';
        setVictory({
          winnerColor: turn,
          winnerName: winner.name,
          reason,
          totalMoves: nextHistory.length,
        });
      }
    },
    [board, turn, history, positionCounts, redPlayer, blackPlayer]
  );

  const executeDirectMove = useCallback(
    (from: Position, to: Position) => {
      const piece = board[from.row][from.col];
      if (!piece) return;
      const spentMs = Math.max(200, Date.now() - turnStartRef.current);
      const isCapture = Boolean(board[to.row][to.col]);

      setSelectedPos(null);
      setSlidingMove({ piece, from, to, arrived: false });

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setSlidingMove({ piece, from, to, arrived: true });
        });
      });

      window.setTimeout(() => {
        soundEngine.playPieceMoveSfx(isCapture);
        setSlidingMove(null);
        commitMove(from, to, spentMs);
      }, 190);
    },
    [board, commitMove]
  );

  // Multi-core BOT AI turn controller: 5 to 7 seconds strictly!
  useEffect(() => {
    if (screen !== 'playing' || mode !== 'bot' || turn !== 'black') {
      setBotThinkingRemainSec(null);
      return;
    }
    if (victory || slidingMove || undoRequest || confirmAction) return;

    let cancelled = false;
    const reqId = ++aiRequestIdRef.current;

    // Thinking duration strictly between 5.0 and 7.0 seconds
    const thinkTargetMs = 5000 + Math.floor(Math.random() * 2001);
    const startTs = Date.now();
    setBotThinkingRemainSec(Math.ceil(thinkTargetMs / 1000));

    let bestResult: AISearchResult | null = null;
    let allWorkersDone = false;
    let moved = false;

    const dispatchBotMove = () => {
      if (cancelled || moved) return;
      moved = true;
      window.clearInterval(countdownId);
      setBotThinkingRemainSec(null);
      if (bestResult) {
        setBotStrategyNote(`${blackPlayer.name}: ${bestResult.strategyName}`);
        executeDirectMove(bestResult.from, bestResult.to);
      } else {
        setVictory({
          winnerColor: 'red',
          winnerName: redPlayer.name,
          reason: 'Địch Thủ Hết Nước Đi',
          totalMoves: history.length,
        });
      }
    };

    const countdownId = window.setInterval(() => {
      if (cancelled) return;
      const elapsed = Date.now() - startTs;
      const remain = Math.max(0, (thinkTargetMs - elapsed) / 1000);
      setBotThinkingRemainSec(remain);

      if (elapsed >= thinkTargetMs && allWorkersDone) {
        dispatchBotMove();
      } else if (elapsed >= 6900 && bestResult) {
        // Hard 7s ceiling guarantee
        dispatchBotMove();
      }
    }, 200);

    const pool = workerPoolRef.current;
    const moveCoords = history.map((h) => ({ from: h.move.from, to: h.move.to }));
    const legalMoves = getAllCandidateMoves(board, 'black', repetitionState).filter(
      (m) => !m.violatesRepetition
    );

    if (legalMoves.length === 0) {
      window.clearInterval(countdownId);
      setBotThinkingRemainSec(null);
      setVictory({
        winnerColor: 'red',
        winnerName: redPlayer.name,
        reason: 'Địch Thủ Hết Nước Đi',
        totalMoves: history.length,
      });
      return;
    }

    // Split root candidate moves evenly across hardware CPU worker pool
    const numWorkers = Math.min(pool.length, legalMoves.length);
    const buckets: string[][] = Array.from({ length: numWorkers }, () => []);
    legalMoves.forEach((m, idx) => {
      buckets[idx % numWorkers].push(`${m.from.row}${m.from.col}-${m.to.row}${m.to.col}`);
    });

    let completedCount = 0;
    const cleanups: (() => void)[] = [];

    for (let wIdx = 0; wIdx < numWorkers; wIdx++) {
      const worker = pool[wIdx];
      const handleMsg = (
        e: MessageEvent<{ requestId: number; result: AISearchResult | null }>
      ) => {
        if (e.data.requestId !== reqId) return;
        worker.removeEventListener('message', handleMsg);
        if (cancelled) return;

        const res = e.data.result;
        if (res && (!bestResult || res.score > bestResult.score)) {
          bestResult = res;
        }
        completedCount++;
        if (completedCount >= numWorkers) {
          allWorkersDone = true;
          if (Date.now() - startTs >= thinkTargetMs) {
            dispatchBotMove();
          }
        }
      };

      worker.addEventListener('message', handleMsg);
      cleanups.push(() => worker.removeEventListener('message', handleMsg));
      worker.postMessage({
        requestId: reqId,
        board,
        turn: 'black',
        moveCoords,
        rep: repetitionState,
        timeBudgetMs: 4200,
        allowedRootKeys: buckets[wIdx],
      });
    }

    return () => {
      cancelled = true;
      window.clearInterval(countdownId);
      cleanups.forEach((fn) => fn());
    };
  }, [
    screen,
    mode,
    turn,
    victory,
    slidingMove,
    undoRequest,
    confirmAction,
    board,
    history,
    repetitionState,
    blackPlayer.name,
    redPlayer.name,
    executeDirectMove,
  ]);

  const handleSquareClick = useCallback(
    (row: number, col: number) => {
      soundEngine.unlock();
      if (slidingMove || victory || undoRequest) return;
      if (mode === 'bot' && turn === 'black') return;

      const clickedPiece = board[row][col];

      if (clickedPiece && clickedPiece.color === turn) {
        soundEngine.playSelectSfx();
        setSelectedPos({ row, col });
        return;
      }

      if (!selectedPos) return;

      const targetInfo = legalTargets.find((t) => t.row === row && t.col === col);
      if (!targetInfo) {
        setSelectedPos(null);
        return;
      }

      if (targetInfo.violatesRepetition) {
        showNotice('Vi phạm luật: Không được đi nước trùng lặp hoặc trường chiếu!');
        return;
      }

      executeDirectMove(selectedPos, { row, col });
    },
    [
      board,
      turn,
      mode,
      selectedPos,
      legalTargets,
      slidingMove,
      victory,
      undoRequest,
      executeDirectMove,
      showNotice,
    ]
  );

  const resetMatchState = useCallback((nextMode: GameMode, rName: string, bName: string) => {
    const fresh = createInitialBoard();
    setMode(nextMode);
    setBoard(fresh);
    setTurn('red');
    setHistory([]);
    setPositionCounts({ [computeBoardHash(fresh, 'red')]: 1 });
    setSelectedPos(null);
    setSlidingMove(null);
    setVictory(null);
    setUndoRequest(null);
    setNotice(null);
    setBotStrategyNote(null);
    setBotThinkingRemainSec(null);
    setRedTurnMs(0);
    setBlackTurnMs(0);
    turnStartRef.current = Date.now();

    setRedPlayer({
      name: rName,
      color: 'red',
      isBot: false,
      undoRemaining: 1,
      totalThinkMs: 0,
    });
    setBlackPlayer({
      name: bName,
      color: 'black',
      isBot: nextMode === 'bot',
      undoRemaining: 1,
      totalThinkMs: 0,
    });
    setScreen('playing');
  }, []);

  const handleStartBot = () => {
    soundEngine.unlock();
    resetMatchState('bot', 'Kỳ Thủ Đỏ', pickRandomBotName());
  };

  const handleStartPvp = (rName: string, bName: string) => {
    soundEngine.unlock();
    resetMatchState('pvp', rName, bName);
  };

  const handleNewGame = () => {
    soundEngine.unlock();
    setConfirmAction(null);
    const nextBot = mode === 'bot' ? pickRandomBotName() : blackPlayer.name;
    resetMatchState(mode, redPlayer.name, nextBot);
  };

  const handleExit = () => {
    aiRequestIdRef.current++;
    setConfirmAction(null);
    setVictory(null);
    setSlidingMove(null);
    setUndoRequest(null);
    setScreen('menu');
  };

  const requestNewGameConfirm = () => {
    if (victory) {
      handleNewGame();
      return;
    }
    setConfirmAction('new-game');
  };

  const requestExitConfirm = () => {
    if (victory) {
      handleExit();
      return;
    }
    setConfirmAction('exit');
  };

  const handleToggleMute = () => {
    soundEngine.unlock();
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Undo exactly 1 last move ("chỉ còn 1 nước thôi") or 1 turn back to requester
  const applyUndoStep = useCallback(
    (requester: PieceColor) => {
      if (history.length === 0) return;

      // In PvP: undo 1 single ply if the last move was by the requester, or back 1 ply to replay the last move
      // In BOT mode: if BOT hasn't moved yet (it's Black's turn), undo 1 ply; if BOT already replied, undo back to Red's move so Red can replay
      let revertIdx = history.length - 1;
      if (mode === 'bot' && history[revertIdx].turnBefore !== requester) {
        if (history.length >= 2) revertIdx = history.length - 2;
      }

      const targetEntry = history[revertIdx];
      const remainingHistory = history.slice(0, revertIdx);

      const freshCounts: Record<string, number> = {
        [computeBoardHash(createInitialBoard(), 'red')]: 1,
      };
      for (const h of remainingHistory) {
        freshCounts[h.hashAfter] = (freshCounts[h.hashAfter] ?? 0) + 1;
      }

      setBoard(targetEntry.boardBefore);
      setTurn(targetEntry.turnBefore);
      setHistory(remainingHistory);
      setPositionCounts(freshCounts);
      setSelectedPos(null);
      setRedTurnMs(0);
      setBlackTurnMs(0);
      turnStartRef.current = Date.now();

      if (requester === 'red') {
        setRedPlayer((p) => ({ ...p, undoRemaining: 0 }));
      } else {
        setBlackPlayer((p) => ({ ...p, undoRemaining: 0 }));
      }
      showNotice(
        `Đã hoàn lại 1 nước cho ${requester === 'red' ? redPlayer.name : blackPlayer.name}.`
      );
    },
    [history, mode, redPlayer.name, blackPlayer.name, showNotice]
  );

  const handleRequestUndo = (requester: PieceColor) => {
    if (slidingMove || victory || undoRequest) return;
    const reqPlayer = requester === 'red' ? redPlayer : blackPlayer;
    if (reqPlayer.undoRemaining <= 0) {
      showNotice(`${reqPlayer.name} đã hết lượt Xin Đi Lại (1/1)!`);
      return;
    }

    const hasMoved = history.some((h) => h.turnBefore === requester);
    if (!hasMoved) {
      showNotice(`${reqPlayer.name} chưa đi nước nào để xin đi lại!`);
      return;
    }

    const responder: PieceColor = requester === 'red' ? 'black' : 'red';
    const respPlayer = responder === 'red' ? redPlayer : blackPlayer;

    if (respPlayer.isBot) {
      setUndoRequest({
        requester,
        responder,
        status: 'bot-deciding',
        message: `${respPlayer.name} đang suy xét lời xin đi lại 1 nước...`,
      });

      window.setTimeout(() => {
        const botAgrees = Math.random() > 0.25;
        if (botAgrees) {
          setUndoRequest(null);
          applyUndoStep(requester);
          showNotice(`${respPlayer.name} đã "Đồng Ý" cho ${reqPlayer.name} đi lại 1 nước!`);
        } else {
          setUndoRequest({
            requester,
            responder,
            status: 'rejected-notice',
            message: `${respPlayer.name} chọn "Không" — Quân tử nhất ngôn, hạ thủ bất hoàn!`,
          });
        }
      }, 850);
    } else {
      setUndoRequest({
        requester,
        responder,
        status: 'pending',
      });
    }
  };

  if (screen !== 'playing') {
    return (
      <ModeScreens
        screen={screen}
        muted={muted}
        onToggleMute={handleToggleMute}
        onStartBot={handleStartBot}
        onGoPvpSetup={() => setScreen('pvp-setup')}
        onStartPvp={handleStartPvp}
        onBackToMenu={() => setScreen('menu')}
      />
    );
  }

  const isBoardBusy = Boolean(slidingMove || victory || undoRequest || confirmAction);
  const canUndoAny = history.length > 0 && !victory;

  return (
    <div className="relative h-dvh w-screen overflow-hidden flex flex-col md:flex-row items-stretch justify-between bg-[#f2eadb] dark:bg-[#0b0c10] text-stone-900 dark:text-stone-100 transition-colors duration-200">
      <img
        src={ancientWarBackdrop}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-10 dark:opacity-35 pointer-events-none"
      />
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-amber-50/45 via-transparent to-stone-300/35 dark:from-[#08090c]/55 dark:via-[#08090c]/40 dark:to-[#07080b]/85" />

      {/* Mobile / Portrait Compact Top Bar */}
      <div className="relative z-20 flex md:hidden flex-col px-2.5 py-1 bg-white/90 dark:bg-[#0e1015]/90 border-b border-stone-300 dark:border-amber-800/40 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span
                className={`text-xs font-bold truncate ${
                  turn === 'black'
                    ? 'text-stone-950 dark:text-amber-200 animate-turn-blink'
                    : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                {blackPlayer.name}
              </span>
              <span className="font-mono-nums text-[11px] text-amber-700 dark:text-amber-300 shrink-0">
                {formatDurationMs(blackTurnMs)}
              </span>
            </div>
            {botThinkingRemainSec !== null && turn === 'black' && (
              <div className="text-[10px] text-amber-700 dark:text-amber-400">
                BOT đang nghĩ ({botThinkingRemainSec.toFixed(0)}s)
              </div>
            )}
          </div>

          <DeviceSystemClock compact />

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={!canUndoAny || isBoardBusy || blackPlayer.undoRemaining <= 0 || blackPlayer.isBot}
              onClick={() => handleRequestUndo('black')}
              className="px-2 py-1 rounded bg-stone-200 dark:bg-zinc-800 border border-stone-400 dark:border-zinc-600 text-[10px] text-stone-800 dark:text-stone-200 disabled:opacity-35"
            >
              Lùi Đen ({blackPlayer.undoRemaining})
            </button>
            <button
              type="button"
              onClick={handleToggleMute}
              className="p-1.5 rounded bg-stone-200 dark:bg-zinc-800 border border-stone-400 dark:border-amber-700/50 text-amber-700 dark:text-amber-200"
              aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            >
              {muted ? (
                <VolumeX className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>
        <div className="text-center leading-none pt-0.5">
          <span className="font-display text-[11px] font-bold tracking-wider animate-neon-dev">
            Trần Cường DEV
          </span>
        </div>
      </div>

      {/* Desktop Left Panel */}
      <div className="relative z-20">
        <LeftBattlePanel
          redPlayer={redPlayer}
          blackPlayer={blackPlayer}
          turn={turn}
          redTurnMs={redTurnMs}
          blackTurnMs={blackTurnMs}
          botThinkingRemainSec={botThinkingRemainSec}
          botStrategyNote={botStrategyNote}
          checkedColor={checkedColor}
          history={history}
        />
      </div>

      {/* Centered Full-Height Raised Wood Chessboard (Guaranteed zero distortion) */}
      <main className="relative z-10 flex-1 min-w-0 min-h-0 h-full py-1 md:py-2 px-1 flex items-center justify-center">
        <TerrainBoard
          board={board}
          turn={turn}
          selectedPos={selectedPos}
          legalTargets={legalTargets}
          lastMove={lastMove}
          checkedColor={checkedColor}
          slidingMove={slidingMove}
          onSquareClick={handleSquareClick}
          disabled={isBoardBusy || (mode === 'bot' && turn === 'black')}
        />

        {notice && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-lg bg-white/95 dark:bg-[#14151b]/95 border border-amber-600/80 text-stone-900 dark:text-amber-100 text-xs sm:text-sm font-medium shadow-xl whitespace-nowrap">
            {notice}
          </div>
        )}
      </main>

      {/* Desktop Right Panel */}
      <div className="relative z-20">
        <RightBattlePanel
          redPlayer={redPlayer}
          blackPlayer={blackPlayer}
          muted={muted}
          onToggleMute={handleToggleMute}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onRequestUndo={handleRequestUndo}
          onNewGame={requestNewGameConfirm}
          onExit={requestExitConfirm}
          canUndo={canUndoAny}
          isBusy={isBoardBusy}
        />
      </div>

      {/* Mobile / Portrait Compact Bottom Bar */}
      <div className="relative z-20 flex md:hidden items-center justify-between gap-2 px-2.5 py-1.5 bg-white/90 dark:bg-[#0e1015]/90 border-t border-stone-300 dark:border-amber-800/40 shrink-0">
        <div className="min-w-0 flex-1 flex items-center gap-2">
          <span
            className={`text-xs font-bold truncate ${
              turn === 'red'
                ? 'text-rose-700 dark:text-rose-300 animate-turn-blink'
                : 'text-rose-700/75 dark:text-rose-200/80'
            }`}
          >
            {redPlayer.name}
          </span>
          <span className="font-mono-nums text-[11px] text-amber-700 dark:text-amber-300 shrink-0">
            {formatDurationMs(redTurnMs)}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={!canUndoAny || isBoardBusy || redPlayer.undoRemaining <= 0}
            onClick={() => handleRequestUndo('red')}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded bg-rose-50 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-700/60 text-[11px] font-medium text-rose-800 dark:text-rose-100 disabled:opacity-35"
          >
            <Undo2 className="w-3 h-3" />
            <span>Lùi ({redPlayer.undoRemaining})</span>
          </button>
          <button
            type="button"
            onClick={handleToggleTheme}
            className="p-1.5 rounded bg-stone-200 dark:bg-zinc-800 border border-stone-400 dark:border-zinc-600 text-stone-800 dark:text-amber-300"
            aria-label="Chế Độ Sáng Tối"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={requestNewGameConfirm}
            className="p-1.5 rounded bg-amber-700 text-amber-50"
            aria-label="Chơi Ván Mới"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={requestExitConfirm}
            className="p-1.5 rounded bg-stone-200 dark:bg-zinc-800 border border-stone-400 dark:border-zinc-600 text-stone-800 dark:text-stone-200"
            aria-label="Thoát"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Undo Request Confirmation Modal ("Đồng Ý" / "Không") */}
      {undoRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4">
          <div className="max-w-sm w-full rounded-xl border-2 border-amber-600/80 bg-[#fcf8f0] dark:bg-[#121319] p-6 text-center shadow-2xl">
            <h3 className="font-display text-2xl font-bold text-stone-900 dark:text-amber-100">
              Lời Xin Đi Lại
            </h3>

            {undoRequest.status === 'pending' && (
              <>
                <p className="mt-2.5 text-sm text-stone-700 dark:text-stone-300">
                  <span className="font-semibold text-amber-700 dark:text-amber-200">
                    {undoRequest.requester === 'red' ? redPlayer.name : blackPlayer.name}
                  </span>{' '}
                  ({undoRequest.requester === 'red' ? 'Cờ Đỏ' : 'Cờ Đen'}) xin đi lại 1 nước.{' '}
                  <span className="font-semibold text-amber-700 dark:text-amber-200">
                    {undoRequest.responder === 'red' ? redPlayer.name : blackPlayer.name}
                  </span>{' '}
                  có chấp thuận không?
                </p>
                <div className="mt-5 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const req = undoRequest.requester;
                      setUndoRequest(null);
                      applyUndoStep(req);
                    }}
                    className="px-5 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-sm cursor-pointer"
                  >
                    Đồng Ý
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const respName =
                        undoRequest.responder === 'red' ? redPlayer.name : blackPlayer.name;
                      setUndoRequest(null);
                      showNotice(`${respName} đã chọn "Không" cho đi lại.`);
                    }}
                    className="px-5 py-2.5 rounded-lg bg-stone-200 dark:bg-zinc-800 hover:bg-stone-300 dark:hover:bg-zinc-700 border border-stone-400 dark:border-zinc-600 text-stone-800 dark:text-stone-200 font-medium text-sm cursor-pointer"
                  >
                    Không
                  </button>
                </div>
              </>
            )}

            {undoRequest.status === 'bot-deciding' && (
              <p className="mt-3 text-sm text-amber-700 dark:text-amber-200">
                {undoRequest.message}
              </p>
            )}

            {undoRequest.status === 'rejected-notice' && (
              <>
                <p className="mt-3 text-sm text-rose-600 dark:text-rose-300">
                  {undoRequest.message}
                </p>
                <button
                  type="button"
                  onClick={() => setUndoRequest(null)}
                  className="mt-5 px-5 py-2 rounded-lg bg-stone-200 dark:bg-zinc-800 hover:bg-stone-300 dark:hover:bg-zinc-700 border border-stone-400 dark:border-zinc-600 text-stone-800 dark:text-stone-200 text-sm cursor-pointer"
                >
                  Tiếp Tục Trận Đấu
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Exit / New Game Confirmation Modal ("Đồng Ý" / "Không") */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4">
          <div className="max-w-sm w-full rounded-xl border-2 border-amber-600/80 bg-[#fcf8f0] dark:bg-[#121319] p-6 text-center shadow-2xl">
            <h3 className="font-display text-2xl font-bold text-stone-900 dark:text-amber-100">
              {confirmAction === 'exit' ? 'Xác Nhận Thoát' : 'Xác Nhận Chơi Ván Mới'}
            </h3>
            <p className="mt-3 text-sm sm:text-base font-medium text-stone-700 dark:text-stone-200">
              {confirmAction === 'exit'
                ? 'Bạn Có Đồng Ý Rời Ván Cờ Đang Chơi'
                : 'Bạn Có Đồng Ý Rời Ván Cờ Đang Chơi Để Chơi Ván Mới'}
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={confirmAction === 'exit' ? handleExit : handleNewGame}
                className="px-6 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-sm cursor-pointer"
              >
                Đồng Ý
              </button>
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="px-6 py-2.5 rounded-lg bg-stone-200 dark:bg-zinc-800 hover:bg-stone-300 dark:hover:bg-zinc-700 border border-stone-400 dark:border-zinc-600 text-stone-800 dark:text-stone-200 font-medium text-sm cursor-pointer"
              >
                Không
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory 3D Fireworks + Falling Multi-Species Flowers + Victory Banner */}
      {victory && (
        <CelebrationEffects
          victory={victory}
          onNewGame={handleNewGame}
          onExit={handleExit}
        />
      )}
    </div>
  );
}
