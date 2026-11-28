import { ALL_LEVELS } from '../../levels.ts';
import { iconGear } from '../icons.ts';
import { openDevSheet, openSettingsSheet } from '../sheets.ts';
import { fishArt, holeArt, penguinArt, rockArt } from '../sprites.ts';
import type { Deps } from '../types.ts';

/** ホームの絵。岩・魚・ペンギン・氷穴が一列に並ぶ。 */
const art = (): string => `
<div class="home-hero" aria-hidden="true">
  ${rockArt().replace('spr rock-art', 'spr rock-art hero-rock')}
  ${fishArt().replace('spr fish-art', 'spr fish-art hero-fish')}
  ${penguinArt().replace('spr penguin-art', 'spr penguin-art hero-peng')}
  ${holeArt().replace('spr hole-art', 'spr hole-art hero-hole')}
</div>`;

export function renderHome(root: HTMLElement, deps: Deps): () => void {
  const { store } = deps;
  const draw = (): void => {
    const total = store.total();
    root.innerHTML = `
      <div class="app app-home home-screen">
        <div class="home-top">
          <button class="icon-btn settings-btn" type="button" aria-label="設定">${iconGear()}</button>
        </div>
        <div class="home">
          <div class="home-art">${art()}</div>
          <h1 class="home-title">ペンギンすべり</h1>
          <p class="home-sub">さかなを あつめて こおりの あなへ</p>
          <div class="home-buttons">
            <button class="home-btn primary resume-btn" type="button">${total > 0 ? 'つづきから' : 'はじめる'}</button>
            <button class="home-btn select-btn" type="button">ステージを えらぶ</button>
          </div>
          <p class="home-progress">★ ${total} / ${ALL_LEVELS.length * 3}</p>
        </div>
        <button class="dev-pill" type="button">テスト用</button>
      </div>`;
  };
  draw();
  const onClick = (ev: Event): void => {
    const t = ev.target as HTMLElement;
    if (t.closest('.resume-btn')) deps.go({ screen: 'play', levelId: store.firstUncleared() });
    else if (t.closest('.select-btn')) deps.go({ screen: 'select' });
    else if (t.closest('.settings-btn')) openSettingsSheet();
    else if (t.closest('.dev-pill')) openDevSheet(store, draw);
  };
  root.addEventListener('click', onClick);
  return () => root.removeEventListener('click', onClick);
}
