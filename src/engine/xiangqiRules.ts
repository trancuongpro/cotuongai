import { Board, Move, Piece, PieceColor, PieceType, Position } from './xiangqiTypes';

export const ROWS = 10;
export const COLS = 9;

export function createInitialBoard(): Board {
  const board: Board = Array.from({ length: ROWS }, () => Array<Piece | null>(COLS).fill(null));
  let uid = 1;
  const put = (r: number, c: number, type: PieceType, color: PieceColor) => {
    board[r][c] = { id: `${color}-${type}-${uid++}`, type, color };
  };

  // Black (top: rows 0..4)
  const backRow: PieceType[] = ['R', 'H', 'E', 'A', 'K', 'A', 'E', 'H', 'R'];
  backRow.forEach((t, c) => put(0, c, t, 'black'));
  put(2, 1, 'C', 'black');
  put(2, 7, 'C', 'black');
  [0, 2, 4, 6, 8].forEach((c) => put(3, c, 'P', 'black'));

  // Red (bottom: rows 5..9)
  backRow.forEach((t, c) => put(9, c, t, 'red'));
  put(7, 1, 'C', 'red');
  put(7, 7, 'C', 'red');
  [0, 2, 4, 6, 8].forEach((c) => put(6, c, 'P', 'red'));

  return board;
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function applyMoveOnBoard(board: Board, from: Position, to: Position): Board {
  const next = cloneBoard(board);
  const piece = next[from.row][from.col];
  next[to.row][to.col] = piece;
  next[from.row][from.col] = null;
  return next;
}

export function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < ROWS && c >= 0 && c < COLS;
}

export function inPalace(r: number, c: number, color: PieceColor): boolean {
  if (c < 3 || c > 5) return false;
  return color === 'red' ? r >= 7 && r <= 9 : r >= 0 && r <= 2;
}

export function isOnOwnSide(r: number, color: PieceColor): boolean {
  return color === 'red' ? r >= 5 : r <= 4;
}

// Deterministic Zobrist-like board+turn key (fast & collision-free)
export function computeBoardHash(board: Board, turn: PieceColor): string {
  let s = turn === 'red' ? 'R:' : 'B:';
  for (let r = 0; r < ROWS; r++) {
    let empty = 0;
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c];
      if (!p) {
        empty++;
      } else {
        if (empty > 0) {
          s += empty;
          empty = 0;
        }
        s += p.color === 'red' ? p.type : p.type.toLowerCase();
      }
    }
    if (empty > 0) s += empty;
    if (r < ROWS - 1) s += '/';
  }
  return s;
}

export function findGeneral(board: Board, color: PieceColor): Position | null {
  const rStart = color === 'red' ? 7 : 0;
  const rEnd = color === 'red' ? 9 : 2;
  for (let r = rStart; r <= rEnd; r++) {
    for (let c = 3; c <= 5; c++) {
      const p = board[r][c];
      if (p && p.color === color && p.type === 'K') {
        return { row: r, col: c };
      }
    }
  }
  return null;
}

export function areGeneralsFacing(board: Board): boolean {
  const redK = findGeneral(board, 'red');
  const blackK = findGeneral(board, 'black');
  if (!redK || !blackK || redK.col !== blackK.col) return false;
  const col = redK.col;
  for (let r = blackK.row + 1; r < redK.row; r++) {
    if (board[r][col] !== null) return false;
  }
  return true;
}

// Pseudo-legal targets for a piece at (r, c)
export function getPseudoTargets(board: Board, r: number, c: number): Position[] {
  const piece = board[r][c];
  if (!piece) return [];
  const { type, color } = piece;
  const targets: Position[] = [];
  const enemy = color === 'red' ? 'black' : 'red';

  const canLand = (tr: number, tc: number) => {
    const t = board[tr][tc];
    return !t || t.color === enemy;
  };

  if (type === 'K') {
    const dirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (inPalace(nr, nc, color) && canLand(nr, nc)) {
        targets.push({ row: nr, col: nc });
      }
    }
  } else if (type === 'A') {
    const dirs = [
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ];
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (inPalace(nr, nc, color) && canLand(nr, nc)) {
        targets.push({ row: nr, col: nc });
      }
    }
  } else if (type === 'E') {
    const dirs = [
      [-2, -2],
      [-2, 2],
      [2, -2],
      [2, 2],
    ];
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      const eyeR = r + dr / 2;
      const eyeC = c + dc / 2;
      if (
        inBounds(nr, nc) &&
        isOnOwnSide(nr, color) &&
        board[eyeR][eyeC] === null &&
        canLand(nr, nc)
      ) {
        targets.push({ row: nr, col: nc });
      }
    }
  } else if (type === 'H') {
    const jumps = [
      [-2, -1, -1, 0],
      [-2, 1, -1, 0],
      [2, -1, 1, 0],
      [2, 1, 1, 0],
      [-1, -2, 0, -1],
      [1, -2, 0, -1],
      [-1, 2, 0, 1],
      [1, 2, 0, 1],
    ];
    for (const [dr, dc, lr, lc] of jumps) {
      const nr = r + dr;
      const nc = c + dc;
      const legR = r + lr;
      const legC = c + lc;
      if (inBounds(nr, nc) && board[legR][legC] === null && canLand(nr, nc)) {
        targets.push({ row: nr, col: nc });
      }
    }
  } else if (type === 'R') {
    const dirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        const t = board[nr][nc];
        if (!t) {
          targets.push({ row: nr, col: nc });
        } else {
          if (t.color === enemy) targets.push({ row: nr, col: nc });
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  } else if (type === 'C') {
    const dirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      let jumped = false;
      while (inBounds(nr, nc)) {
        const t = board[nr][nc];
        if (!jumped) {
          if (!t) {
            targets.push({ row: nr, col: nc });
          } else {
            jumped = true;
          }
        } else {
          if (t) {
            if (t.color === enemy) targets.push({ row: nr, col: nc });
            break;
          }
        }
        nr += dr;
        nc += dc;
      }
    }
  } else if (type === 'P') {
    const forward = color === 'red' ? -1 : 1;
    const fr = r + forward;
    if (inBounds(fr, c) && canLand(fr, c)) {
      targets.push({ row: fr, col: c });
    }
    if (!isOnOwnSide(r, color)) {
      for (const dc of [-1, 1]) {
        const nc = c + dc;
        if (inBounds(r, nc) && canLand(r, nc)) {
          targets.push({ row: r, col: nc });
        }
      }
    }
  }

  return targets;
}

export function isSquareAttacked(board: Board, target: Position, byColor: PieceColor): boolean {
  const { row: tr, col: tc } = target;

  // Check orthogonal rays for R, C, K
  const orthoDirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (const [dr, dc] of orthoDirs) {
    let nr = tr + dr;
    let nc = tc + dc;
    let screenCount = 0;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) {
        if (screenCount === 0) {
          if (p.color === byColor && (p.type === 'R' || p.type === 'K')) {
            return true;
          }
          if (p.color === byColor && p.type === 'P') {
            // Enemy pawn attacks 1 step forward or sideways if crossed river
            const pawnForward = byColor === 'red' ? -1 : 1;
            // From p to target is (-dr, -dc)
            const moveDr = -dr;
            const moveDc = -dc;
            if (Math.abs(nr - tr) + Math.abs(nc - tc) === 1) {
              if (moveDr === pawnForward && moveDc === 0) return true;
              if (!isOnOwnSide(nr, byColor) && moveDr === 0 && Math.abs(moveDc) === 1) return true;
            }
          }
          screenCount = 1;
        } else if (screenCount === 1) {
          if (p.color === byColor && p.type === 'C') {
            return true;
          }
          break;
        }
      }
      nr += dr;
      nc += dc;
    }
  }

  // Check Horse attacks (reverse leg check: leg is adjacent to target's diagonal, i.e., next to attacker)
  const horseFromTarget = [
    [-2, -1, -1, -1],
    [-2, 1, -1, 1],
    [2, -1, 1, -1],
    [2, 1, 1, 1],
    [-1, -2, -1, -1],
    [1, -2, 1, -1],
    [-1, 2, -1, 1],
    [1, 2, 1, 1],
  ];
  for (const [dr, dc, legDr, legDc] of horseFromTarget) {
    const hr = tr + dr;
    const hc = tc + dc;
    if (inBounds(hr, hc)) {
      const p = board[hr][hc];
      if (p && p.color === byColor && p.type === 'H') {
        // Leg from horse (hr, hc) toward (tr, tc)
        const actualLegR = hr + (Math.abs(dr) === 2 ? -Math.sign(dr) : 0);
        const actualLegC = hc + (Math.abs(dc) === 2 ? -Math.sign(dc) : 0);
        void legDr;
        void legDc;
        if (board[actualLegR][actualLegC] === null) return true;
      }
    }
  }

  // Check Advisor & Elephant (only relevant if target is inside palace or general check, kept complete)
  const diag1 = [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ];
  for (const [dr, dc] of diag1) {
    const ar = tr + dr;
    const ac = tc + dc;
    if (inBounds(ar, ac)) {
      const p = board[ar][ac];
      if (p && p.color === byColor && p.type === 'A' && inPalace(tr, tc, byColor)) {
        return true;
      }
    }
  }

  const diag2 = [
    [-2, -2],
    [-2, 2],
    [2, -2],
    [2, 2],
  ];
  for (const [dr, dc] of diag2) {
    const er = tr + dr;
    const ec = tc + dc;
    if (inBounds(er, ec) && !isOnOwnSide(tr, byColor === 'red' ? 'black' : 'red')) {
      const p = board[er][ec];
      if (p && p.color === byColor && p.type === 'E' && board[tr + dr / 2][tc + dc / 2] === null) {
        return true;
      }
    }
  }

  return false;
}

export function isInCheck(board: Board, color: PieceColor): boolean {
  const kingPos = findGeneral(board, color);
  if (!kingPos) return true;
  if (areGeneralsFacing(board)) return true;
  const enemy: PieceColor = color === 'red' ? 'black' : 'red';
  return isSquareAttacked(board, kingPos, enemy);
}

export interface RepetitionState {
  positionCounts: Record<string, number>;
  recentCheckHashes: string[]; // hashes that resulted in a check recently
}

export function isMoveIllegalRepetition(
  nextHash: string,
  causesCheck: boolean,
  rep?: RepetitionState
): boolean {
  if (!rep) return false;
  const count = rep.positionCounts[nextHash] ?? 0;
  // Rule 1: 3-fold exact repetition is strictly forbidden ("không được đi nước trùng lặp")
  if (count >= 2) return true;
  // Rule 2: Perpetual check ("trường chiếu") — repeating a position while giving check is forbidden immediately
  if (causesCheck && rep.recentCheckHashes.includes(nextHash)) return true;
  return false;
}

export interface CandidateMove {
  from: Position;
  to: Position;
  piece: Piece;
  captured: Piece | null;
  isCheck: boolean;
  nextHash: string;
  violatesRepetition: boolean;
}

export function getAllCandidateMoves(
  board: Board,
  turn: PieceColor,
  rep?: RepetitionState
): CandidateMove[] {
  const results: CandidateMove[] = [];
  const nextTurn: PieceColor = turn === 'red' ? 'black' : 'red';

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const piece = board[r][c];
      if (!piece || piece.color !== turn) continue;
      const from = { row: r, col: c };
      const pseudo = getPseudoTargets(board, r, c);
      for (const to of pseudo) {
        const nextBoard = applyMoveOnBoard(board, from, to);
        if (isInCheck(nextBoard, turn)) continue; // cannot leave own General in check or face Generals
        const causesCheck = isInCheck(nextBoard, nextTurn);
        const nextHash = computeBoardHash(nextBoard, nextTurn);
        const violatesRepetition = isMoveIllegalRepetition(nextHash, causesCheck, rep);
        results.push({
          from,
          to,
          piece,
          captured: board[to.row][to.col],
          isCheck: causesCheck,
          nextHash,
          violatesRepetition,
        });
      }
    }
  }
  return results;
}

export function getLegalMovesForPiece(
  board: Board,
  from: Position,
  turn: PieceColor,
  rep?: RepetitionState
): CandidateMove[] {
  const piece = board[from.row][from.col];
  if (!piece || piece.color !== turn) return [];
  const nextTurn: PieceColor = turn === 'red' ? 'black' : 'red';
  const pseudo = getPseudoTargets(board, from.row, from.col);
  const moves: CandidateMove[] = [];

  for (const to of pseudo) {
    const nextBoard = applyMoveOnBoard(board, from, to);
    if (isInCheck(nextBoard, turn)) continue;
    const causesCheck = isInCheck(nextBoard, nextTurn);
    const nextHash = computeBoardHash(nextBoard, nextTurn);
    const violatesRepetition = isMoveIllegalRepetition(nextHash, causesCheck, rep);
    moves.push({
      from,
      to,
      piece,
      captured: board[to.row][to.col],
      isCheck: causesCheck,
      nextHash,
      violatesRepetition,
    });
  }
  return moves;
}

export function formatXiangqiNotation(piece: Piece, from: Position, to: Position): string {
  const prefixMap: Record<PieceType, string> = {
    K: 'Tg',
    A: 'S',
    E: 'T',
    H: 'M',
    R: 'X',
    C: 'P',
    P: 'B',
  };
  // Standard Vietnamese file numbering: Red counts right-to-left (1..9), Black counts left-to-right (1..9)
  const fileOf = (col: number, color: PieceColor) =>
    color === 'red' ? 9 - col : col + 1;
  const f1 = fileOf(from.col, piece.color);
  const f2 = fileOf(to.col, piece.color);
  const code = prefixMap[piece.type];

  if (from.row === to.row) {
    return `${code}${f1}-${f2}`;
  }
  const advancing = piece.color === 'red' ? to.row < from.row : to.row > from.row;
  const dir = advancing ? '.' : '/';
  const dist = Math.abs(to.row - from.row);
  if (piece.type === 'H' || piece.type === 'E' || piece.type === 'A') {
    return `${code}${f1}${dir}${f2}`;
  }
  return `${code}${f1}${dir}${dist}`;
}

export function buildMoveObject(
  board: Board,
  from: Position,
  to: Position
): Move {
  const piece = board[from.row][from.col]!;
  const captured = board[to.row][to.col];
  const nextBoard = applyMoveOnBoard(board, from, to);
  const enemy: PieceColor = piece.color === 'red' ? 'black' : 'red';
  const isCheck = isInCheck(nextBoard, enemy);
  return {
    from,
    to,
    piece,
    captured,
    notation: formatXiangqiNotation(piece, from, to),
    isCheck,
  };
}

/**
 * Returns step-by-step grid waypoints from `from` to `to` (excluding `from`, including `to`)
 * so warriors march/gallop/roll intersection-by-intersection realistically.
 */
export function getMoveWaypoints(from: Position, to: Position, type: PieceType): Position[] {
  const dr = to.row - from.row;
  const dc = to.col - from.col;
  const points: Position[] = [];

  if (type === 'H') {
    // 1 orthogonal leg step, then final diagonal step
    const leg: Position =
      Math.abs(dr) === 2
        ? { row: from.row + Math.sign(dr), col: from.col }
        : { row: from.row, col: from.col + Math.sign(dc) };
    points.push(leg, { row: to.row, col: to.col });
    return points;
  }

  if (type === 'E') {
    // Step through elephant eye to destination
    points.push({ row: from.row + dr / 2, col: from.col + dc / 2 }, { row: to.row, col: to.col });
    return points;
  }

  const steps = Math.max(Math.abs(dr), Math.abs(dc));
  const stepR = steps === 0 ? 0 : dr / steps;
  const stepC = steps === 0 ? 0 : dc / steps;
  for (let i = 1; i <= steps; i++) {
    points.push({ row: from.row + stepR * i, col: from.col + stepC * i });
  }
  return points;
}
