import { Board, PieceColor, Position } from './xiangqiTypes';
import { getAllCandidateMoves } from './xiangqiRules';

export interface BookMoveResult {
  from: Position;
  to: Position;
  openingName: string;
}

interface BookEntry {
  from: [number, number];
  to: [number, number];
  name: string;
  weight: number;
}

/**
 * Classic Xiangqi Opening & Trap Book ("Kỳ Phổ Cổ Kim")
 * Keyed by move-history string in internal coordinates: "r1c1-r2c2,..."
 * Also supports automatic left-right board mirroring so book works on both flanks!
 */
const OPENING_BOOK: Record<string, BookEntry[]> = {
  // Ply 0 (Red opening)
  '': [
    { from: [7, 7], to: [7, 4], name: 'Pháo Đầu (Trung Pháo)', weight: 5 },
    { from: [7, 1], to: [7, 4], name: 'Pháo Đầu Tả Dực', weight: 3 },
    { from: [9, 6], to: [7, 4], name: 'Phi Tượng Cuộc', weight: 2 },
    { from: [6, 6], to: [5, 6], name: 'Tiên Nhân Chỉ Lộ', weight: 3 },
    { from: [7, 1], to: [7, 5], name: 'Quá Cung Pháo', weight: 2 },
  ],
  // Black responses to Red 7,7->7,4 (Pháo 2 bình 5)
  '77-74': [
    { from: [0, 7], to: [2, 6], name: 'Bình Phong Mã (Mã 8 tấn 7)', weight: 5 },
    { from: [2, 7], to: [2, 4], name: 'Thuận Pháo (Pháo 8 bình 5)', weight: 4 },
    { from: [2, 1], to: [2, 4], name: 'Nghịch Pháo (Pháo 2 bình 5)', weight: 3 },
    { from: [0, 1], to: [2, 2], name: 'Đơn Đề Mã', weight: 2 },
  ],
  // Pháo Đầu vs Bình Phong Mã: Red plays Mã 2 tấn 3 (9,7->7,6)
  '77-74,07-26': [
    { from: [9, 7], to: [7, 6], name: 'Pháo Đầu đối Bình Phong Mã', weight: 5 },
    { from: [9, 1], to: [7, 2], name: 'Pháo Đầu Lưỡng Đầu Xà', weight: 3 },
  ],
  '77-74,07-26,97-76': [
    { from: [3, 6], to: [4, 6], name: 'Bình Phong Mã Tiến Tốt 7', weight: 5 },
    { from: [0, 1], to: [2, 2], name: 'Bình Phong Mã Song Mã', weight: 5 },
  ],
  '77-74,07-26,97-76,01-22': [
    { from: [9, 8], to: [9, 7], name: 'Trực Xa Pháo Đầu', weight: 5 },
    { from: [6, 2], to: [5, 2], name: 'Pháo Đầu Tiến Tốt 7', weight: 3 },
    { from: [6, 4], to: [5, 4], name: 'Cấp Tiến Trung Binh', weight: 3 },
  ],
  '77-74,07-26,97-76,01-22,98-97': [
    { from: [0, 8], to: [0, 7], name: 'Bình Phong Mã Trực Xa', weight: 4 },
    { from: [2, 1], to: [2, 2], name: 'Bình Phong Mã Pháo 2 bình 3', weight: 4 },
    { from: [3, 6], to: [4, 6], name: 'Bình Phong Mã Khai Thông Mã Lộ', weight: 4 },
  ],
  '77-74,07-26,97-76,36-46': [
    { from: [9, 8], to: [9, 7], name: 'Trung Pháo Quá Hà Xa', weight: 5 },
    { from: [6, 6], to: [5, 6], name: 'Trung Pháo Tiến Tam Binh', weight: 3 },
  ],
  '77-74,07-26,97-76,36-46,98-97': [
    { from: [0, 1], to: [2, 2], name: 'Bình Phong Mã Hoàn Chỉnh', weight: 5 },
    { from: [2, 1], to: [3, 1], name: 'Bình Phong Mã Tuần Hà Pháo', weight: 3 },
  ],
  // Thuận Pháo lines
  '77-74,27-24': [
    { from: [9, 7], to: [7, 6], name: 'Thuận Pháo Trực Xa', weight: 5 },
    { from: [9, 1], to: [7, 2], name: 'Thuận Pháo Hoành Xa', weight: 3 },
  ],
  '77-74,27-24,97-76': [
    { from: [0, 7], to: [2, 6], name: 'Thuận Pháo Đối Công', weight: 5 },
    { from: [0, 8], to: [1, 8], name: 'Thuận Pháo Hoành Xa Phá Trận', weight: 4 },
  ],
  '77-74,27-24,97-76,07-26': [
    { from: [9, 8], to: [9, 7], name: 'Thuận Pháo Trực Xa Khai Cuộc', weight: 5 },
  ],
  '77-74,27-24,97-76,07-26,98-97': [
    { from: [0, 8], to: [0, 7], name: 'Thuận Pháo Song Xa Tranh Tiên', weight: 5 },
    { from: [0, 1], to: [2, 2], name: 'Thuận Pháo Song Mã Hộ Giá', weight: 3 },
  ],
  // Nghịch Pháo lines
  '77-74,21-24': [
    { from: [9, 7], to: [7, 6], name: 'Nghịch Pháo Chính Cuộc', weight: 5 },
  ],
  '77-74,21-24,97-76': [
    { from: [0, 1], to: [2, 2], name: 'Nghịch Pháo Liên Hoàn Mã', weight: 5 },
    { from: [0, 7], to: [2, 6], name: 'Nghịch Pháo Tam Bộ Hổ', weight: 3 },
  ],
  // Phi Tượng Cuộc
  '96-74': [
    { from: [2, 1], to: [2, 5], name: 'Quá Cung Pháo Phá Tượng', weight: 4 },
    { from: [2, 7], to: [2, 4], name: 'Tả Trung Pháo Công Tượng', weight: 4 },
    { from: [3, 6], to: [4, 6], name: 'Khởi Tốt Đối Phi Tượng', weight: 3 },
  ],
  // Tiên Nhân Chỉ Lộ
  '66-56': [
    { from: [3, 6], to: [4, 6], name: 'Đối Binh Cục', weight: 4 },
    { from: [2, 1], to: [2, 6], name: 'Tốt Đế Pháo', weight: 5 },
    { from: [0, 6], to: [2, 4], name: 'Phi Tượng Đối Tiên Nhân', weight: 3 },
  ],
  '66-56,21-26': [
    { from: [7, 7], to: [7, 4], name: 'Tiên Nhân Chỉ Lộ Chuyển Pháo Đầu', weight: 4 },
    { from: [9, 6], to: [7, 4], name: 'Tiên Nhân Phi Tượng', weight: 4 },
  ],
  // Quá Cung Pháo
  '71-75': [
    { from: [2, 7], to: [2, 4], name: 'Trung Pháo Phá Quá Cung', weight: 4 },
    { from: [0, 7], to: [2, 6], name: 'Khởi Mã Ứng Quá Cung', weight: 4 },
  ],
};

function encodeKey(coords: { from: Position; to: Position }[], mirror: boolean): string {
  return coords
    .map((m) => {
      const fc = mirror ? 8 - m.from.col : m.from.col;
      const tc = mirror ? 8 - m.to.col : m.to.col;
      return `${m.from.row}${fc}-${m.to.row}${tc}`;
    })
    .join(',');
}

export function lookupOpeningBook(
  board: Board,
  turn: PieceColor,
  moveCoords: { from: Position; to: Position }[]
): BookMoveResult | null {
  if (moveCoords.length > 10) return null;

  const legal = getAllCandidateMoves(board, turn).filter((m) => !m.violatesRepetition);
  if (legal.length === 0) return null;

  for (const mirror of [false, true]) {
    const key = encodeKey(moveCoords, mirror);
    const entries = OPENING_BOOK[key];
    if (!entries || entries.length === 0) continue;

    // Filter entries that are actually legal on the current board
    const validEntries = entries.filter((e) => {
      const fr = e.from[0];
      const fc = mirror ? 8 - e.from[1] : e.from[1];
      const tr = e.to[0];
      const tc = mirror ? 8 - e.to[1] : e.to[1];
      return legal.some(
        (m) => m.from.row === fr && m.from.col === fc && m.to.row === tr && m.to.col === tc
      );
    });

    if (validEntries.length === 0) continue;

    // Weighted random choice from master book lines
    const totalWeight = validEntries.reduce((acc, e) => acc + e.weight, 0);
    let roll = Math.random() * totalWeight;
    for (const entry of validEntries) {
      roll -= entry.weight;
      if (roll <= 0) {
        return {
          from: { row: entry.from[0], col: mirror ? 8 - entry.from[1] : entry.from[1] },
          to: { row: entry.to[0], col: mirror ? 8 - entry.to[1] : entry.to[1] },
          openingName: entry.name,
        };
      }
    }
    const fallback = validEntries[0];
    return {
      from: { row: fallback.from[0], col: mirror ? 8 - fallback.from[1] : fallback.from[1] },
      to: { row: fallback.to[0], col: mirror ? 8 - fallback.to[1] : fallback.to[1] },
      openingName: fallback.name,
    };
  }

  return null;
}
