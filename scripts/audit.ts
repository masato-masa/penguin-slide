// 全面の再検証: 解ける・最少手数が par と一致（4〜14）・最少の解がちょうど 1 通り・解の再生が通る・面が重複しない・盤の寸法。
//   npm test
import { type Board, isWin, parseRows, step } from '../src/engine.ts';
import data from '../src/levels.json' with { type: 'json' };
import { solve } from '../src/solver.ts';

const ALL = data.flatMap((w) => w.levels);
let ng = 0;
const seen = new Set<string>();
const t0 = Date.now();
const pars: number[] = [];
for (const l of ALL) {
  const b: Board = parseRows(l.rows);
  const s = solve(b);
  const problems: string[] = [];
  if (b.start < 0 || b.goal < 0 || b.fish.length < 1) problems.push('P / G / 魚が足りない');
  if (s.par < 0) problems.push('解けない');
  if (s.par !== l.par) problems.push(`par 不一致（解いた結果 ${s.par}、面の値 ${l.par}）`);
  if (l.par < 4 || l.par > 14) problems.push(`par が範囲外 ${l.par}`);
  if (s.optimal !== 1) problems.push(`最少の解が ${s.optimal} 通り`);
  if (b.w > 7 || b.h > 8) problems.push('盤が大きすぎる');
  // 解の再生
  let pos = b.start;
  let mask = 0;
  for (const d of s.moves) {
    const m = step(b, pos, mask, d);
    if (!m) { problems.push('再生で壁にぶつかる'); break; }
    pos = m.pos;
    mask = m.mask;
  }
  if (!isWin(b, pos, mask)) problems.push('解の再生が通らない');
  const k = l.rows.join('/');
  if (seen.has(k)) problems.push('重複');
  seen.add(k);
  pars.push(l.par);
  if (problems.length) {
    ng++;
    console.log(`NG ${l.id}: ${problems.join(' / ')}`);
  }
}
console.log(`${ALL.length} 面、par ${Math.min(...pars)}〜${Math.max(...pars)}、NG ${ng}（${Date.now() - t0}ms）`);
process.exit(ng ? 1 : 0);
