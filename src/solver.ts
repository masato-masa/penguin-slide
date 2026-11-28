import { type Board, type Dir, fullMask, isWin, step } from './engine.ts';

export interface Solution {
  par: number; // 最少手数（解けなければ -1）
  optimal: number; // 最少手数の手順の本数
  moves: Dir[]; // その 1 本
}

/** (位置, 取った魚) を状態とする幅優先探索。最少手順の本数も数える。 */
export function solveFrom(b: Board, pos0: number, mask0: number): Solution {
  const nf = 1 << b.fish.length;
  const n = b.w * b.h * nf;
  const dist = new Int32Array(n).fill(-1);
  const ways = new Float64Array(n);
  const parent = new Int32Array(n).fill(-1);
  const pdir = new Int8Array(n);
  const s0 = pos0 * nf + mask0;
  let frontier = [s0];
  dist[s0] = 0;
  ways[s0] = 1;
  const wins: number[] = [];
  for (let d = 0; frontier.length && !wins.length; d++) {
    const next: number[] = [];
    for (const s of frontier) {
      const p = (s / nf) | 0;
      const m = s % nf;
      if (isWin(b, p, m)) {
        wins.push(s);
        continue;
      }
      for (let dir = 0; dir < 4; dir++) {
        const mv = step(b, p, m, dir as Dir);
        if (!mv) continue;
        const t = mv.pos * nf + mv.mask;
        if (dist[t]! < 0) {
          dist[t] = d + 1;
          parent[t] = s;
          pdir[t] = dir;
          next.push(t);
        }
        if (dist[t] === d + 1) ways[t] = ways[t]! + ways[s]!;
      }
    }
    frontier = next;
  }
  if (!wins.length) return { par: -1, optimal: 0, moves: [] };
  const moves: Dir[] = [];
  let s = wins[0]!;
  while (parent[s]! >= 0) {
    moves.unshift(pdir[s]! as Dir);
    s = parent[s]!;
  }
  return { par: moves.length, optimal: wins.reduce((a, w) => a + ways[w]!, 0), moves };
}

export const solve = (b: Board): Solution => solveFrom(b, b.start, 0);

/** ヒント: いまの状態から最短の次の 1 手。解けない（行き止まり）なら null。 */
export function hintMove(b: Board, pos: number, mask: number): Dir | null {
  if (isWin(b, pos, mask)) return null;
  const s = solveFrom(b, pos, mask);
  return s.par > 0 ? s.moves[0]! : null;
}

export { fullMask };
