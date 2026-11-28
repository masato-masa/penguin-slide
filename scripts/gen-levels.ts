// 面の生成。「手筋（滑る道すじ）を先に決めて、止まるための岩を足していく」作り方で、
// 最少手数が目標どおり・最少の解が 1 通りになるものだけを採用する。レベル番号 → シードで決定的。
//   npm run levels   → src/levels.json
import { writeFileSync } from 'node:fs';
import { DX, DY, type Dir, parseRows } from '../src/engine.ts';
import { solve } from '../src/solver.ts';

const mulberry = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

interface Spec {
  name: string;
  trick: string;
  w: number;
  h: number;
  pars: number[];
  fish: number[];
  decoy: number;
}
const WORLDS: Spec[] = [
  { name: 'はじめの こおり', trick: '止まるまで すべる', w: 5, h: 5, pars: [4, 4, 5, 5, 5], fish: [1, 1, 1, 1, 2], decoy: 0.1 },
  { name: 'ちいさな いわ', trick: '岩で止まる', w: 5, h: 6, pars: [5, 5, 6, 6, 6], fish: [1, 2, 2, 2, 2], decoy: 0.12 },
  { name: 'さかなの みち', trick: '魚は とおりぬけでOK', w: 6, h: 6, pars: [6, 6, 7, 7, 7], fish: [2, 2, 2, 3, 3], decoy: 0.14 },
  { name: 'ひろい うみ', trick: 'ゴールは 止まる', w: 6, h: 7, pars: [7, 7, 8, 8, 8], fish: [2, 3, 3, 3, 3], decoy: 0.16 },
  { name: 'いわの もり', trick: '遠まわり', w: 7, h: 7, pars: [8, 8, 9, 9, 9], fish: [3, 3, 3, 3, 4], decoy: 0.18 },
  { name: 'ひとやすみ', trick: '行きすぎない', w: 7, h: 7, pars: [9, 10, 10, 10, 11], fish: [3, 3, 4, 4, 4], decoy: 0.2 },
  { name: 'ながい みち', trick: '手順を つなぐ', w: 7, h: 8, pars: [10, 11, 11, 12, 12], fish: [3, 4, 4, 4, 4], decoy: 0.2 },
  { name: 'ぺんぎん めいじん', trick: 'さいごの 難関', w: 7, h: 8, pars: [12, 12, 13, 13, 14], fish: [4, 4, 4, 4, 4], decoy: 0.2 },
];

function attempt(sp: Spec, tp: number, nf: number, rnd: () => number): string[] | null {
  const { w, h } = sp;
  const at = (x: number, y: number): number => y * w + x;
  const rock = new Uint8Array(w * h);
  let x = (rnd() * w) | 0;
  let y = (rnd() * h) | 0;
  const start = at(x, y);
  const visited = new Set<number>([start]); // 通ったマス
  const stops = new Set<number>([start]);
  let prev = -1;
  let guard = 0;
  for (let k = 0; k < tp; k++) {
    if (++guard > 200) return null;
    const dir = ((rnd() * 4) | 0) as Dir;
    if (dir === prev) {
      k--;
      continue;
    }
    // この向きに、いまの岩まで行ける距離
    let nat = 0;
    for (;;) {
      const nx = x + DX[dir] * (nat + 1);
      const ny = y + DY[dir] * (nat + 1);
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || rock[at(nx, ny)]) break;
      nat++;
    }
    let dist = 0;
    if (nat > 0 && rnd() < 0.5) dist = nat;
    else {
      // 途中に新しい岩を置いて止める: 止まるマス j の先 (j+1) が盤内で、通った道でない
      const opts: number[] = [];
      for (let j = 1; j < nat; j++) {
        if (!visited.has(at(x + DX[dir] * (j + 1), y + DY[dir] * (j + 1)))) opts.push(j);
      }
      if (!opts.length) {
        if (nat > 0) dist = nat;
        else {
          k--;
          continue;
        }
      } else dist = opts[(rnd() * opts.length) | 0]!;
      if (dist < nat) rock[at(x + DX[dir] * (dist + 1), y + DY[dir] * (dist + 1))] = 1;
    }
    const cells: number[] = [];
    for (let j = 1; j <= dist; j++) cells.push(at(x + DX[dir] * j, y + DY[dir] * j));
    const stop = cells[cells.length - 1]!;
    if (stops.has(stop)) return null; // 同じ場所に戻る手筋は避ける
    for (const c of cells) visited.add(c);
    stops.add(stop);
    x = stop % w;
    y = (stop / w) | 0;
    prev = dir;
  }
  const goal = at(x, y);
  const cand = [...visited].filter((c) => c !== start && c !== goal);
  if (cand.length < nf) return null;
  const fish = new Set<number>();
  while (fish.size < nf) fish.add(cand[(rnd() * cand.length) | 0]!);
  // 飾りの岩: 通っていないマスへ
  const free: number[] = [];
  for (let i = 0; i < w * h; i++) if (!visited.has(i) && !rock[i]) free.push(i);
  const nd = Math.round(free.length * sp.decoy * (0.6 + rnd() * 0.8));
  for (let i = 0; i < nd && free.length; i++) rock[free.splice((rnd() * free.length) | 0, 1)[0]!] = 1;
  const rows: string[] = [];
  for (let yy = 0; yy < h; yy++) {
    let r = '';
    for (let xx = 0; xx < w; xx++) {
      const i = at(xx, yy);
      r += i === start ? 'P' : i === goal ? 'G' : fish.has(i) ? 'F' : rock[i] ? '#' : '.';
    }
    rows.push(r);
  }
  return rows;
}

/** 空いて見える所（3×3 がぜんぶ空き）に飾りの岩を足す。最少手数と「最少の解が 1 通り」が変わらない位置にだけ置く。 */
function decorate(rows: string[], par: number, rnd: () => number): string[] {
  const h = rows.length;
  const w = rows[0]!.length;
  const g = rows.map((r) => r.split(''));
  const empty = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < w && y < h && g[y]![x] === '.';
  const voids = (): number => {
    let n = 0;
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        let ok = true;
        for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 1; dx++) if (!empty(x + dx, y + dy)) ok = false;
        if (ok) n++;
      }
    return n;
  };
  const density = (): number => g.reduce((a, r) => a + r.filter((c) => c === '#').length, 0) / (w * h);
  const tried = new Set<number>();
  while ((density() < 0.2 || voids() > 0) && density() < 0.26) {
    // 近くが空いているマスほど、飾りの置き場所に向く
    let best = -1;
    let bestScore = -1;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (!empty(x, y) || tried.has(y * w + x)) continue;
        let sc = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (empty(x + dx, y + dy)) sc++;
        sc += rnd() * 0.9;
        if (sc > bestScore) {
          bestScore = sc;
          best = y * w + x;
        }
      }
    if (best < 0) break;
    tried.add(best);
    const x = best % w;
    const y = (best / w) | 0;
    g[y]![x] = '#';
    const sv = solve(parseRows(g.map((r) => r.join(''))));
    if (sv.par !== par || sv.optimal !== 1) g[y]![x] = '.';
  }
  return g.map((r) => r.join(''));
}

const out: { name: string; trick: string; levels: { id: string; rows: string[]; par: number }[] }[] = [];
let totalTries = 0;
WORLDS.forEach((sp, wi) => {
  const levels: { id: string; rows: string[]; par: number }[] = [];
  sp.pars.forEach((tp, li) => {
    let found: { rows: string[]; par: number } | null = null;
    for (let seed = 1; !found; seed++) {
      const rnd = mulberry(((wi * 8 + li + 1) * 7919 + seed * 40503) | 0);
      const rows = attempt(sp, tp, sp.fish[li]!, rnd);
      totalTries++;
      if (!rows) continue;
      const s = solve(parseRows(rows));
      // 最少手数は目標どおり（4〜14）、最少の解は 1 通り
      if (s.par !== tp || s.par < 4 || s.par > 14 || s.optimal !== 1) continue;
      found = { rows: decorate(rows, s.par, mulberry(seed * 31 + wi * 8 + li)), par: s.par };
    }
    levels.push({ id: `${wi + 1}-${li + 1}`, rows: found!.rows, par: found!.par });
  });
  out.push({ name: sp.name, trick: sp.trick, levels });
  console.log(`W${wi + 1} ${sp.name}: par ${levels.map((l) => l.par).join(',')}`);
});
writeFileSync('src/levels.json', JSON.stringify(out, null, 1));
console.log(`done, tries ${totalTries}`);
