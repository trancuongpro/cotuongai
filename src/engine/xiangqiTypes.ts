export type PieceColor = 'red' | 'black';

export type PieceType =
  | 'K' // Tướng (General)
  | 'A' // Sĩ (Advisor)
  | 'E' // Tượng (Elephant)
  | 'H' // Mã (Horse)
  | 'R' // Xe (Chariot)
  | 'C' // Pháo (Cannon)
  | 'P'; // Tốt / Binh (Soldier/Archer)

export interface Piece {
  id: string;
  type: PieceType;
  color: PieceColor;
}

export type Board = (Piece | null)[][];

export interface Position {
  row: number; // 0..9 (0 = Black top, 9 = Red bottom)
  col: number; // 0..8 (0 = Left, 8 = Right)
}

export interface Move {
  from: Position;
  to: Position;
  piece: Piece;
  captured: Piece | null;
  notation: string;
  isCheck: boolean;
}

export interface HistoryEntry {
  boardBefore: Board;
  turnBefore: PieceColor;
  move: Move;
  hashAfter: string;
  wasCheckAfter: boolean;
  redTimeSpentMs: number;
  blackTimeSpentMs: number;
}

export type GameMode = 'bot' | 'pvp';
export type GameScreen = 'menu' | 'pvp-setup' | 'playing';

export interface PlayerInfo {
  name: string;
  color: PieceColor;
  isBot: boolean;
  undoRemaining: number;
  totalThinkMs: number;
}

export interface UndoRequest {
  requester: PieceColor;
  responder: PieceColor;
  status: 'pending' | 'bot-deciding' | 'rejected-notice';
  message?: string;
}

export interface VictoryInfo {
  winnerColor: PieceColor;
  winnerName: string;
  reason: string;
  totalMoves: number;
}

export const PIECE_HANZI: Record<PieceColor, Record<PieceType, string>> = {
  red: {
    K: '帥',
    A: '仕',
    E: '相',
    H: '傌',
    R: '俥',
    C: '炮',
    P: '兵',
  },
  black: {
    K: '將',
    A: '士',
    E: '象',
    H: '馬',
    R: '車',
    C: '砲',
    P: '卒',
  },
};

// 50 authentic ancient / kiếm hiệp chess master names for BOT AI
export const ANCIENT_BOT_NAMES: readonly string[] = [
  'Độc Cô Cầu Bại',
  'Đông Phương Bất Bại',
  'Gia Cát Khổng Minh',
  'Tư Mã Trọng Đạt',
  'Hoàng Dược Sư',
  'Vô Nhai Tử',
  'Lý Tầm Hoan',
  'Tiêu Phong',
  'Đoàn Dự',
  'Hư Trúc',
  'Trương Tam Phong',
  'Phong Thanh Dương',
  'Lệnh Hồ Xung',
  'Dương Quá',
  'Quách Tĩnh',
  'Kiều Phong',
  'Tây Môn Xuy Tuyết',
  'Diệp Cô Thành',
  'Lục Tiểu Phụng',
  'Sở Lưu Hương',
  'Hoa Mãn Lâu',
  'Tạ Tốn',
  'Trương Vô Kỵ',
  'Chu Bá Thông',
  'Âu Dương Phong',
  'Hồng Thất Công',
  'Đoàn Trí Hưng',
  'Vương Trùng Dương',
  'Mộ Dung Phục',
  'Cưu Ma Trí',
  'Tả Lãnh Thiền',
  'Nhậm Ngã Hành',
  'Bàng Thống',
  'Chu Du',
  'Quách Gia',
  'Tuân Úc',
  'Trần Cung',
  'Lục Tốn',
  'Khương Duy',
  'Hàn Tín',
  'Trương Lương',
  'Tôn Tẫn',
  'Bàng Quyên',
  'Quỷ Cốc Tử',
  'Bạch Khởi',
  'Liêm Pha',
  'Lý Mục',
  'Vương Tiễn',
  'Hạng Vũ',
  'Lưu Bá Ôn',
];
