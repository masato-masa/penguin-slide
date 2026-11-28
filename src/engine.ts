// ペンギンすべり: 氷の盤をすべる規則。岩・盤の外は壁。魚は通過で取れる。ゴールは「止まった」ときだけ入れる。
export const DX = [0, 1, 0, -1] as const; // 0 上 1 右 2 下 3 左
export const DY = [-1, 0, 1, 0] as const;
export type Dir = 0 | 1 | 2 | 3;

export interface Board {
  w: number;
  h: number;
  rows: string[];
  rock: Uint8Array;
  start: number;
  goal: number;
  fish: number[];
  fishAt: Int8Array; // マス → 魚の番号（無ければ -1）
}

/** '#' 岩  '.' 氷  'P' ペンギン  'F' 魚  'G' ゴール（氷穴） */
export function parseRows(rows: string[]): Board {
  const h = rows.length;
  const w = rows[0]!.length;
  const rock = new Uint8Array(w * h);
  const fishAt = new Int8Array(w * h).fill(-1);
  const fish: number[] = [];
  let start = -1;
  let goal = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const ch = rows[y]![x]!;
      const i = y * w + x;
      if (ch === '#') rock[i] = 1;
      else if (ch === 'P') start = i;
      else if (ch === 'G') goal = i;
      else if (ch === 'F') {
        fishAt[i] = fish.length;
        fish.push(i);
      }
    }
  return { w, h, rows, rock, start, goal, fish, fishAt };
}

export interface Move {
  pos: number;
  mask: number;
  path: number[]; // 通ったマス（止まったマスを含む、出発点は含まない）
}

/** 1 手。動けない（すぐ隣が壁）ときは null。 */
export function step(b: Board, pos: number, mask: number, d: Dir): Move | null {
  let x = pos % b.w;
  let y = (pos / b.w) | 0;
  const path: number[] = [];
  let m = mask;
  for (;;) {
    const nx = x + DX[d];
    const ny = y + DY[d];
    if (nx < 0 || ny < 0 || nx >= b.w || ny >= b.h || b.rock[ny * b.w + nx]) break;
    x = nx;
    y = ny;
    const i = y * b.w + x;
    path.push(i);
    const f = b.fishAt[i]!;
    if (f >= 0) m |= 1 << f;
  }
  if (!path.length) return null;
  return { pos: y * b.w + x, mask: m, path };
}

export const fullMask = (b: Board): number => (1 << b.fish.length) - 1;
export const isWin = (b: Board, pos: number, mask: number): boolean => pos === b.goal && mask === fullMask(b);
