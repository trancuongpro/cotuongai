import { Board, PieceColor, Position } from './xiangqiTypes';
import { RepetitionState } from './xiangqiRules';
import { findBestAIMove } from './xiangqiAI';

export interface AIWorkerRequest {
  requestId: number;
  board: Board;
  turn: PieceColor;
  moveCoords: { from: Position; to: Position }[];
  rep: RepetitionState;
  timeBudgetMs: number;
  allowedRootKeys?: string[];
}

self.onmessage = (e: MessageEvent<AIWorkerRequest>) => {
  const { requestId, board, turn, moveCoords, rep, timeBudgetMs, allowedRootKeys } = e.data;
  const result = findBestAIMove(board, turn, moveCoords, rep, timeBudgetMs, allowedRootKeys);
  self.postMessage({ requestId, result });
};
