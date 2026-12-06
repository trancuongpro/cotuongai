import { Board, PieceColor, PieceType, Position } from './xiangqiTypes';
import {
  applyMoveOnBoard,
  COLS,
  computeBoardHash,
  getAllCandidateMoves,
  inBounds,
  isInCheck,
  RepetitionState,
  ROWS,
} from './xiangqiRules';
import { lookupOpeningBook } from './xiangqiBook';

const PIECE_VALUE: Record<PieceType, number> = {
  K: 10000,
  R: 920,
  C: 460,
  H: 415,
  E: 210,
  A: 210,
  P: 105,
};

const PST_P: number[][] = [
  [10, 12, 14, 16, 18, 16, 14, 12, 10],
  [22, 28, 38, 46, 50, 46, 38, 28, 22],
  [22, 26, 35, 42, 42, 42, 35, 26, 22],
  [20, 25, 30, 34, 36, 34, 30, 25, 20],
  [15, 19, 22, 29, 32, 29, 22, 19, 15],
  [7, 0, 13, 0, 18, 0, 13, 0, 7],
  [7, 0, 7, 0, 16, 0, 7, 0, 7],
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
];

const PST_H: number[][] = [
  [4, 8, 16, 12, 4, 12, 16, 8, 4],
  [4, 10, 28, 18, 8, 18, 28, 10, 4],
  [12, 16, 18, 22, 20, 22, 18, 16, 12],
  [8, 26, 20, 26, 22, 26, 20, 26, 8],
  [12, 16, 26, 24, 26, 24, 26, 16, 12],
  [10, 16, 22, 26, 22, 26, 22, 16, 10],
  [4, 12, 16, 14, 12, 14, 16, 12, 4],
  [4, 8, 14, 12, 18, 12, 14, 8, 4],
  [2, 6, 8, 6, -4, 6, 8, 6, 2],
  [0, -4, 4, 0, 0, 0, 4, -4, 0],
];

const PST_C: number[][] = [
  [6, 4, 0, -10, -12, -10, 0, 4, 6],
  [2, 2, 0, -4, -14, -4, 0, 2, 2],
  [2, 2, 0, -10, -8, -10, 0, 2, 2],
  [0, 0, -2, 4, 12, 4, -2, 0, 0],
  [0, 0, 0, 4, 10, 4, 0, 0, 0],
  [-2, 0, 4, 4, 8, 4, 4, 0, -2],
  [0, 0, 0, 2, 6, 2, 0, 0, 0],
  [4, 0, 8, 8, 20, 8, 8, 0, 4],
  [0, 2, 4, 6, 8, 6, 4, 2, 0],
  [0, 0, 2, 6, 6, 6, 2, 0, 0],
];

const PST_R: number[][] = [
  [14, 16, 14, 20, 18, 20, 14, 16, 14],
  [18, 22, 20, 26, 28, 26, 20, 22, 18],
  [12, 14, 14, 20, 20, 20, 14, 14, 12],
  [12, 18, 16, 24, 24, 24, 16, 18, 12],
  [12, 14, 14, 20, 20, 20, 14, 14, 12],
  [12, 16, 14, 22, 22, 22, 14, 16, 12],
  [6, 10, 8, 16, 16, 16, 8, 10, 6],
  [4, 8, 6, 14, 12, 14, 6, 8, 4],
  [8, 6, 8, 16, 8, 16, 8, 6, 8],
  [-2, 10, 6, 14, 12, 14, 6, 10, -2],
];

const HORSE_LEGS: [number, number][] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

function evaluateBoard(board: Board, perspective: PieceColor): number {
  let redScore = 0;
  let blackScore = 0;
  let redAdvisors = 0;
  let blackAdvisors = 0;
  let redElephants = 0;
  let blackElephants = 0;
  let redChariots = 0;
  let blackChariots = 0;

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c];
      if (!p) continue;
      const isRed = p.color === 'red';
      const pr = isRed ? r : 9 - r;
      let val = PIECE_VALUE[p.type];

      switch (p.type) {
        case 'P':
          val += PST_P[pr][c] * 2.1;
          break;
        case 'H': {
          val += PST_H[pr][c] * 1.6;
          // Horse leg freedom bonus
          let freeLegs = 0;
          for (const [dr, dc] of HORSE_LEGS) {
            if (inBounds(r + dr, c + dc) && board[r + dr][c + dc] === null) {
              freeLegs++;
            }
          }
          val += freeLegs * 7;
          break;
        }
        case 'C':
          val += PST_C[pr][c] * 1.6;
          if (c === 4) val += 22;
          break;
        case 'R': {
          val += PST_R[pr][c] * 1.75;
          if (isRed) redChariots++;
          else blackChariots++;
          // Enemy pawn rank (7th rank) invasion bonus
          if (pr === 2 || pr === 3) val += 24;
          // Open / semi-open file bonus
          let blockers = 0;
          for (let rr = 0; rr < ROWS; rr++) {
            if (rr !== r && board[rr][c]) blockers++;
          }
          if (blockers <= 1) val += 18;
          break;
        }
        case 'A':
          if (isRed) redAdvisors++;
          else blackAdvisors++;
          if (pr === 8 && c === 4) val += 14;
          break;
        case 'E':
          if (isRed) redElephants++;
          else blackElephants++;
          if (pr === 7 && c === 4) val += 16;
          break;
        case 'K':
          if (pr === 9 && c === 4) val += 14;
          break;
      }

      if (isRed) redScore += val;
      else blackScore += val;
    }
  }

  // Pair defense & king safety against enemy chariots
  if (redAdvisors === 2) redScore += 24;
  if (blackAdvisors === 2) blackScore += 24;
  if (redElephants === 2) redScore += 20;
  if (blackElephants === 2) blackScore += 20;

  if (blackChariots > 0 && redAdvisors === 0) redScore -= 45;
  if (redChariots > 0 && blackAdvisors === 0) blackScore -= 45;

  const diff = redScore - blackScore;
  return perspective === 'red' ? diff : -diff;
}

interface SearchMove {
  from: Position;
  to: Position;
  captured: PieceType | null;
  pieceType: PieceType;
  isCheck: boolean;
  nextHash: string;
  scoreGuess: number;
}

interface TTEntry {
  depth: number;
  score: number;
  flag: 'EXACT' | 'LOWER' | 'UPPER';
  bestKey?: string;
}

export interface AISearchResult {
  from: Position;
  to: Position;
  score: number;
  depth: number;
  strategyName: string;
}

export function findBestAIMove(
  board: Board,
  turn: PieceColor,
  moveCoords: { from: Position; to: Position }[],
  rep: RepetitionState,
  timeBudgetMs = 4200,
  allowedRootKeys?: string[]
): AISearchResult | null {
  // 1. Opening book lookup
  const bookHit = lookupOpeningBook(board, turn, moveCoords);
  if (bookHit) {
    return {
      from: bookHit.from,
      to: bookHit.to,
      score: 40,
      depth: 1,
      strategyName: `Kỳ phổ: ${bookHit.openingName}`,
    };
  }

  const moveKey = (f: Position, t: Position) => `${f.row}${f.col}-${t.row}${t.col}`;
  let legalCandidates = getAllCandidateMoves(board, turn, rep).filter(
    (m) => !m.violatesRepetition
  );
  if (allowedRootKeys && allowedRootKeys.length > 0) {
    const keySet = new Set(allowedRootKeys);
    legalCandidates = legalCandidates.filter((m) => keySet.has(moveKey(m.from, m.to)));
  }
  if (legalCandidates.length === 0) return null;
  if (legalCandidates.length === 1 && !allowedRootKeys) {
    return {
      from: legalCandidates[0].from,
      to: legalCandidates[0].to,
      score: 0,
      depth: 1,
      strategyName: 'Thế cờ bắt buộc',
    };
  }

  const startTime = Date.now();
  let aborted = false;
  let nodes = 0;
  const tt = new Map<string, TTEntry>();
  const killers: (string | null)[][] = Array.from({ length: 32 }, () => [null, null]);
  const historyTable = new Map<string, number>();

  const orderMoves = (
    curBoard: Board,
    curTurn: PieceColor,
    ply: number,
    ttBestKey?: string,
    onlyCaptures = false,
    rootKeyFilter?: Set<string>
  ): SearchMove[] => {
    const cands = getAllCandidateMoves(curBoard, curTurn, ply === 0 ? rep : undefined).filter(
      (m) => !m.violatesRepetition
    );
    const list: SearchMove[] = [];
    for (const c of cands) {
      const key = moveKey(c.from, c.to);
      if (rootKeyFilter && !rootKeyFilter.has(key)) continue;
      if (onlyCaptures && !c.captured && !c.isCheck) continue;

      let guess = 0;
      if (ttBestKey && key === ttBestKey) guess += 200000;
      if (c.captured) {
        guess += 15000 + PIECE_VALUE[c.captured.type] * 12 - PIECE_VALUE[c.piece.type];
      }
      if (c.isCheck) guess += 2200;
      if (killers[ply]?.[0] === key) guess += 1200;
      else if (killers[ply]?.[1] === key) guess += 1000;
      guess += historyTable.get(key) ?? 0;

      list.push({
        from: c.from,
        to: c.to,
        captured: c.captured ? c.captured.type : null,
        pieceType: c.piece.type,
        isCheck: c.isCheck,
        nextHash: c.nextHash,
        scoreGuess: guess,
      });
    }
    list.sort((a, b) => b.scoreGuess - a.scoreGuess);
    return list;
  };

  const quiescence = (
    curBoard: Board,
    curTurn: PieceColor,
    alpha: number,
    beta: number,
    qPly: number
  ): number => {
    if ((++nodes & 511) === 0 && Date.now() - startTime > timeBudgetMs) {
      aborted = true;
      return 0;
    }
    const standPat = evaluateBoard(curBoard, curTurn);
    if (standPat >= beta) return beta;
    if (alpha < standPat) alpha = standPat;
    if (qPly >= 5) return alpha;

    const moves = orderMoves(curBoard, curTurn, 16 + qPly, undefined, true);
    const enemy: PieceColor = curTurn === 'red' ? 'black' : 'red';
    for (const m of moves) {
      const nextB = applyMoveOnBoard(curBoard, m.from, m.to);
      const score = -quiescence(nextB, enemy, -beta, -alpha, qPly + 1);
      if (aborted) return 0;
      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }
    return alpha;
  };

  const negamax = (
    curBoard: Board,
    curTurn: PieceColor,
    depth: number,
    alpha: number,
    beta: number,
    ply: number
  ): number => {
    if ((++nodes & 511) === 0 && Date.now() - startTime > timeBudgetMs) {
      aborted = true;
      return 0;
    }

    const hash = computeBoardHash(curBoard, curTurn);
    const ttEntry = tt.get(hash);
    if (ttEntry && ttEntry.depth >= depth && ply > 0) {
      if (ttEntry.flag === 'EXACT') return ttEntry.score;
      if (ttEntry.flag === 'LOWER') alpha = Math.max(alpha, ttEntry.score);
      else if (ttEntry.flag === 'UPPER') beta = Math.min(beta, ttEntry.score);
      if (alpha >= beta) return ttEntry.score;
    }

    if (depth <= 0) {
      return quiescence(curBoard, curTurn, alpha, beta, 0);
    }

    const inChk = isInCheck(curBoard, curTurn);
    const moves = orderMoves(curBoard, curTurn, ply, ttEntry?.bestKey, false);
    if (moves.length === 0) {
      return -22000 + ply * 50;
    }

    const origAlpha = alpha;
    let bestScore = -Infinity;
    let bestKey = moveKey(moves[0].from, moves[0].to);
    const enemy: PieceColor = curTurn === 'red' ? 'black' : 'red';

    for (let i = 0; i < moves.length; i++) {
      const m = moves[i];
      const nextB = applyMoveOnBoard(curBoard, m.from, m.to);
      const ext = inChk && depth < 4 ? 1 : 0;
      const reduce = !inChk && !m.captured && !m.isCheck && i >= 5 && depth >= 3 ? 1 : 0;

      let score: number;
      if (i === 0) {
        score = -negamax(nextB, enemy, depth - 1 + ext, -beta, -alpha, ply + 1);
      } else {
        // Principal Variation Search (PVS) null-window probe
        score = -negamax(nextB, enemy, depth - 1 + ext - reduce, -alpha - 1, -alpha, ply + 1);
        if (!aborted && score > alpha && (score < beta || reduce > 0)) {
          score = -negamax(nextB, enemy, depth - 1 + ext, -beta, -alpha, ply + 1);
        }
      }
      if (aborted) return 0;

      if (score > bestScore) {
        bestScore = score;
        bestKey = moveKey(m.from, m.to);
      }
      if (score > alpha) alpha = score;
      if (alpha >= beta) {
        if (!m.captured) {
          const mk = moveKey(m.from, m.to);
          if (killers[ply]) {
            killers[ply][1] = killers[ply][0];
            killers[ply][0] = mk;
          }
          historyTable.set(mk, (historyTable.get(mk) ?? 0) + depth * depth);
        }
        break;
      }
    }

    if (tt.size < 95000) {
      tt.set(hash, {
        depth,
        score: bestScore,
        flag: bestScore <= origAlpha ? 'UPPER' : bestScore >= beta ? 'LOWER' : 'EXACT',
        bestKey,
      });
    }
    return bestScore;
  };

  const rootFilter = allowedRootKeys ? new Set(allowedRootKeys) : undefined;
  let bestMove = legalCandidates[0];
  let bestVal = -Infinity;
  let completedDepth = 1;

  for (let depth = 1; depth <= 7; depth++) {
    aborted = false;
    const ordered = orderMoves(
      board,
      turn,
      0,
      moveKey(bestMove.from, bestMove.to),
      false,
      rootFilter
    );
    if (ordered.length === 0) break;

    let curBest = ordered[0];
    let curBestScore = -Infinity;
    let alpha = -30000;
    const beta = 30000;
    const enemy: PieceColor = turn === 'red' ? 'black' : 'red';

    for (const m of ordered) {
      const nextB = applyMoveOnBoard(board, m.from, m.to);
      const score = -negamax(nextB, enemy, depth - 1, -beta, -alpha, 1);
      if (aborted) break;
      if (score > curBestScore) {
        curBestScore = score;
        curBest = m;
      }
      if (score > alpha) alpha = score;
    }

    if (!aborted) {
      bestMove = {
        ...legalCandidates[0],
        from: curBest.from,
        to: curBest.to,
        isCheck: curBest.isCheck,
        nextHash: curBest.nextHash,
      };
      bestVal = curBestScore;
      completedDepth = depth;
      if (bestVal > 16000) break;
    } else {
      break;
    }

    if (Date.now() - startTime > timeBudgetMs * 0.68) break;
  }

  let strategyName = `Tính toán đa luồng (Độ sâu ${completedDepth})`;
  if (bestVal > 16000) strategyName = 'Sát Chiêu Tuyệt Thế';
  else if (bestVal > 350) strategyName = 'Thừa Thắng Truy Kích';
  else if (bestVal < -250) strategyName = 'Phòng Thủ Phản Công';

  return {
    from: bestMove.from,
    to: bestMove.to,
    score: bestVal,
    depth: completedDepth,
    strategyName,
  };
}
