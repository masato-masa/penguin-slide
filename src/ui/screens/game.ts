import { type Board, type Dir, DX, DY, isWin, step } from '../../engine.ts';
import { boardOf, getLevel, nextLevelId, starsFor } from '../../levels.ts';
import { hintMove } from '../../solver.ts';
import { iconBack, iconGear, iconHelp, iconHint, iconReset, iconUndo } from '../icons.ts';
import { fishArt, holeArt, penguinArt, rockArt } from '../sprites.ts';
import { openHelpSheet, openSettingsSheet } from '../sheets.ts';
import { sfx } from '../sfx.ts';
import type { Deps } from '../types.ts';

const SWIPE_PX = 7;
const ARROW_DEG = [0, 90, 180, 270];

export function renderGame(root: HTMLElement, levelId: string, deps: Deps): () => void {
  const def = getLevel(levelId);
  if (!def) {
    deps.go({ screen: 'home' });
    return () => {};
  }
  const level = def;
  const board: Board = boardOf(level);
  const { w, h } = board;
  const next = nextLevelId(level.id);
  const nFish = board.fish.length;

  let pos = board.start;
  let mask = 0;
  const history: { pos: number; mask: number }[] = [];
  let moves = 0;
  let busy = false;
  let cleared = false;
  let disposed = false;
  const timers = new Set<number>();
  const later = (fn: () => void, ms: number): void => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
  };

  let cells = '';
  for (let i = 0; i < w * h; i++) {
    const ch = board.rows[(i / w) | 0]![i % w]!;
    const art = ch === '#' ? rockArt() : ch === 'G' ? holeArt() : ch === 'F' ? fishArt() : '';
    cells += `<div class="cell${ch === '#' ? ' rock' : ''}${ch === 'G' ? ' goal' : ''}" data-i="${i}">${art}</div>`;
  }

  root.innerHTML = `
    <div class="app app-game game-screen">
      <header class="header">
        <div class="header-row">
          <div class="header-left"><button class="icon-btn back-btn" type="button" aria-label="もどる">${iconBack()}</button></div>
          <h1 class="title">${level.id}</h1>
          <div class="header-actions">
            <button class="icon-btn help-btn" type="button" aria-label="遊びかた">${iconHelp()}</button>
            <button class="icon-btn settings-btn" type="button" aria-label="設定">${iconGear()}</button>
          </div>
        </div>
        <div class="status-bar">
          <span class="stat"><span class="stat-label">手数</span><span class="stat-num moves">0</span><span class="stat-label">さいたん ${level.par}</span></span>
          <span class="stat"><span class="stat-label">さかな</span><span class="stat-num got">0</span><span class="stat-label">/ ${nFish}</span></span>
        </div>
      </header>
      <div class="board-wrap">
        <div class="board" style="--cols:${w};--rows:${h}">
          <div class="field">
            ${cells}
            <div class="penguin"><div class="p-in">${penguinArt()}</div><svg class="hint-arrow" viewBox="0 0 24 24" hidden aria-hidden="true"><path d="M5 15 L12 7 L19 15" fill="none" stroke="#ff9d2e" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
          </div>
          <div class="toast" hidden></div>
        </div>
      </div>
      <footer class="footer">
        <button class="tool undo-btn" type="button" aria-label="もどす" disabled>${iconUndo()}</button>
        <button class="tool retry-btn" type="button" aria-label="やりなおし">${iconReset()}</button>
        <button class="tool hint-btn" type="button" aria-label="ヒント">${iconHint()}</button>
      </footer>
      <div class="overlay game-message" hidden>
        <div class="sheet message-card">
          <p class="message-title">クリア!</p>
          <div class="stars"></div>
          <p class="message-moves"></p>
          <div class="message-buttons">
            <button class="sheet-btn next-btn" type="button">つぎへ</button>
            <button class="sheet-btn quiet again-btn" type="button">もういちど</button>
            <button class="sheet-btn quiet select-btn" type="button">ステージせんたく</button>
          </div>
        </div>
      </div>
    </div>`;

  const q = <T extends HTMLElement | SVGElement>(sel: string): T => root.querySelector<T>(sel)!;
  const boardEl = q<HTMLElement>('.board');
  const fieldEl = q<HTMLElement>('.field');
  const pengEl = q<HTMLElement>('.penguin');
  const pinEl = q<HTMLElement>('.p-in');
  const arrowEl = q<SVGElement>('.hint-arrow');
  const toastEl = q<HTMLElement>('.toast');
  const movesEl = q<HTMLElement>('.moves');
  const gotEl = q<HTMLElement>('.got');
  const undoBtn = q<HTMLButtonElement>('.undo-btn');
  const msg = q<HTMLElement>('.game-message');
  const cellEls = Array.from(fieldEl.querySelectorAll<HTMLElement>('.cell'));
  if (!next) q('.next-btn').setAttribute('hidden', '');

  const popcount = (m: number): number => {
    let n = 0;
    for (; m; m &= m - 1) n++;
    return n;
  };

  function place(p: number, ms: number): void {
    pengEl.style.transitionDuration = `${ms}ms`;
    pengEl.style.setProperty('--x', String(p % w));
    pengEl.style.setProperty('--y', String((p / w) | 0));
  }

  /** 状態（pos, mask）を画面へ反映する。アニメ無し。 */
  function sync(): void {
    place(pos, 0);
    board.fish.forEach((c, k) => cellEls[c]!.classList.toggle('taken', (mask & (1 << k)) !== 0));
    movesEl.textContent = String(moves);
    gotEl.textContent = String(popcount(mask));
    undoBtn.disabled = history.length === 0;
  }
  sync();

  let toastTimer = 0;
  const toast = (t: string, ms = 1800): void => {
    toastEl.textContent = t;
    toastEl.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => (toastEl.hidden = true), ms);
  };
  if (level.id === '1-1') toast('スワイプで すべる。岩に ぶつかるまで 止まらないよ', 3200);

  function clearHint(): void {
    arrowEl.setAttribute('hidden', '');
  }

  function squash(d: Dir): void {
    const horiz = d === 1 || d === 3;
    const a = horiz ? 'scale(0.8, 1.14)' : 'scale(1.14, 0.8)';
    const b = horiz ? 'scale(1.06, 0.95)' : 'scale(0.95, 1.06)';
    pinEl.animate([{ transform: 'scale(1,1)' }, { transform: a, offset: 0.3 }, { transform: b, offset: 0.65 }, { transform: 'scale(1,1)' }], {
      duration: 300,
      easing: 'ease-out',
    });
  }

  function showClear(): void {
    if (disposed) return;
    const stars = starsFor(moves, level.par);
    deps.store.record(level.id, stars, moves);
    sfx.clear();
    q('.stars').innerHTML = [0, 1, 2].map((i) => `<span class="star${i < stars ? ' on' : ''}" style="--i:${i}">★</span>`).join('');
    q('.message-moves').textContent =
      moves <= level.par ? `${moves} 手 — さいたん!` : `${moves} 手 ・ あと ${moves - level.par} へらすと ★3`;
    msg.hidden = false;
  }

  function move(d: Dir): void {
    if (busy || cleared || !msg.hidden) return;
    const m = step(board, pos, mask, d);
    if (!m) {
      sfx.nope();
      pinEl.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${DX[d] * 4}px, ${DY[d] * 4}px)` }, { transform: 'translate(0,0)' }], { duration: 140 });
      return;
    }
    busy = true;
    clearHint();
    toastEl.hidden = true;
    history.push({ pos, mask });
    moves++;
    movesEl.textContent = String(moves);
    undoBtn.disabled = false;
    const n = m.path.length;
    const dur = Math.round(110 + 62 * n);
    sfx.slide(dur / 1000);
    place(m.pos, dur);
    // 通りがかりに魚をとる。ease-out の進み具合に合わせて、ペンギンがそのマスに着くころに鳴らす
    let order = 0;
    m.path.forEach((c, i) => {
      const f = board.fishAt[c]!;
      if (f < 0 || mask & (1 << f)) return;
      const p = (i + 0.7) / n;
      const t = Math.min(1, 1 - Math.sqrt(Math.max(0, 1 - p)));
      const k = order++;
      later(() => {
        cellEls[c]!.classList.add('taken');
        sfx.fish(k);
        gotEl.textContent = String(popcount(mask) + k + 1);
      }, dur * t * 0.92);
    });
    later(() => {
      pos = m.pos;
      mask = m.mask;
      gotEl.textContent = String(popcount(mask));
      sfx.stop();
      squash(d);
      busy = false;
      if (isWin(board, pos, mask)) {
        cleared = true;
        later(() => {
          sfx.splash();
          pinEl.animate([{ transform: 'scale(1) rotate(0)', opacity: 1 }, { transform: 'scale(0.1) rotate(200deg)', opacity: 0 }], {
            duration: 420,
            easing: 'ease-in',
            fill: 'forwards',
          });
          cellEls[board.goal]!.classList.add('ripple');
        }, 280);
        later(showClear, 900);
      } else if (pos === board.goal) {
        toast('さかなが のこってるよ');
      }
    }, dur + 20);
  }

  function undo(): void {
    if (busy || cleared || !history.length || !msg.hidden) return;
    const s = history.pop()!;
    pos = s.pos;
    mask = s.mask;
    moves--;
    sfx.undo();
    clearHint();
    pengEl.style.transitionDuration = '180ms';
    sync();
    place(pos, 180);
  }

  function reset(): void {
    timers.forEach((t) => window.clearTimeout(t));
    timers.clear();
    pinEl.getAnimations().forEach((a) => a.cancel());
    pos = board.start;
    mask = 0;
    history.length = 0;
    moves = 0;
    busy = false;
    cleared = false;
    msg.hidden = true;
    cellEls[board.goal]!.classList.remove('ripple');
    clearHint();
    sync();
  }

  function hint(): void {
    if (busy || cleared || !msg.hidden) return;
    const d = hintMove(board, pos, mask);
    if (d === null) {
      toast('ここからは むずかしそう。ひとつ もどしてみよう');
      return;
    }
    arrowEl.style.setProperty('--deg', `${ARROW_DEG[d]}deg`);
    arrowEl.removeAttribute('hidden');
    later(clearHint, 3500);
  }

  // スワイプ（7px 以上）で向きを決める。ほとんど動かさないタップは「タップした側」へ。
  let down: { id: number; x: number; y: number; fired: boolean } | null = null;
  const dirOf = (dx: number, dy: number): Dir => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
  const onPointerDown = (ev: PointerEvent): void => {
    ev.preventDefault();
    down = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, fired: false };
    try {
      boardEl.setPointerCapture(ev.pointerId);
    } catch {
      /* 無視 */
    }
  };
  const onPointerMove = (ev: PointerEvent): void => {
    if (!down || down.fired || ev.pointerId !== down.id) return;
    const dx = ev.clientX - down.x;
    const dy = ev.clientY - down.y;
    if (Math.hypot(dx, dy) < SWIPE_PX) return;
    down.fired = true;
    move(dirOf(dx, dy));
  };
  const onPointerUp = (ev: PointerEvent): void => {
    if (!down || ev.pointerId !== down.id) return;
    const was = down;
    down = null;
    if (was.fired) return;
    const r = pengEl.getBoundingClientRect();
    const dx = ev.clientX - (r.left + r.width / 2);
    const dy = ev.clientY - (r.top + r.height / 2);
    if (Math.hypot(dx, dy) > r.width * 0.3) move(dirOf(dx, dy));
  };
  boardEl.addEventListener('pointerdown', onPointerDown);
  boardEl.addEventListener('pointermove', onPointerMove);
  boardEl.addEventListener('pointerup', onPointerUp);
  boardEl.addEventListener('pointercancel', () => (down = null));

  const onClick = (ev: Event): void => {
    const t = ev.target as HTMLElement;
    if (t.closest('.back-btn')) deps.go({ screen: 'select' });
    else if (t.closest('.help-btn')) openHelpSheet();
    else if (t.closest('.settings-btn')) openSettingsSheet();
    else if (t.closest('.undo-btn')) undo();
    else if (t.closest('.retry-btn')) reset();
    else if (t.closest('.hint-btn')) hint();
    else if (t.closest('.next-btn') && next) deps.go({ screen: 'play', levelId: next });
    else if (t.closest('.again-btn')) reset();
    else if (t.closest('.select-btn')) deps.go({ screen: 'select' });
  };
  root.addEventListener('click', onClick);
  const KEYS: Record<string, Dir> = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3 };
  const onKey = (ev: KeyboardEvent): void => {
    const d = KEYS[ev.key];
    if (d !== undefined) {
      ev.preventDefault();
      move(d);
    } else if (ev.key === 'z' || ev.key === 'Backspace') undo();
  };
  window.addEventListener('keydown', onKey);

  return () => {
    disposed = true;
    timers.forEach((t) => window.clearTimeout(t));
    window.clearTimeout(toastTimer);
    boardEl.removeEventListener('pointerdown', onPointerDown);
    boardEl.removeEventListener('pointermove', onPointerMove);
    boardEl.removeEventListener('pointerup', onPointerUp);
    root.removeEventListener('click', onClick);
    window.removeEventListener('keydown', onKey);
  };
}
