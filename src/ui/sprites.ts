// 盤の部品の絵。コード製の SVG（ChatGPT の画像生成につながらなかったため。つながったら assets-src → PNG に差し替える）。
// どれも 100x100 の中に描き、足もとが下寄り。

const svg = (cls: string, body: string): string =>
  `<svg class="spr ${cls}" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${body}</svg>`;

/** ペンギン（正面）。 */
export const penguinArt = (): string =>
  svg(
    'penguin-art',
    `<ellipse cx="50" cy="90" rx="26" ry="6" fill="#0b2a44" opacity=".22"/>
     <path d="M26 56 C14 60 10 70 14 78 C22 74 26 66 28 60 Z" fill="#26456b"/>
     <path d="M74 56 C86 60 90 70 86 78 C78 74 74 66 72 60 Z" fill="#26456b"/>
     <path d="M50 8 C74 8 80 34 80 58 C80 78 68 90 50 90 C32 90 20 78 20 58 C20 34 26 8 50 8 Z" fill="#2f5583"/>
     <path d="M50 30 C66 30 71 48 71 62 C71 78 62 86 50 86 C38 86 29 78 29 62 C29 48 34 30 50 30 Z" fill="#fbfdff"/>
     <ellipse cx="38" cy="38" rx="6.4" ry="7" fill="#fff"/><ellipse cx="62" cy="38" rx="6.4" ry="7" fill="#fff"/>
     <circle cx="39.5" cy="39" r="3.2" fill="#14263d"/><circle cx="60.5" cy="39" r="3.2" fill="#14263d"/>
     <circle cx="40.6" cy="37.6" r="1.1" fill="#fff"/><circle cx="61.6" cy="37.6" r="1.1" fill="#fff"/>
     <path d="M43 46 Q50 43 57 46 Q54 54 50 55 Q46 54 43 46 Z" fill="#ff9d2e"/>
     <path d="M30 88 Q36 80 44 88 Z M56 88 Q64 80 70 88 Z" fill="#ff9d2e"/>
     <ellipse cx="31" cy="50" rx="4" ry="3" fill="#ff9aa8" opacity=".55"/><ellipse cx="69" cy="50" rx="4" ry="3" fill="#ff9aa8" opacity=".55"/>`,
  );

/** 魚。 */
export const fishArt = (): string =>
  svg(
    'fish-art',
    `<ellipse cx="50" cy="84" rx="20" ry="4.5" fill="#0b2a44" opacity=".16"/>
     <path d="M74 58 L92 44 L90 72 Z" fill="#ff7a45"/>
     <path d="M16 58 C24 36 52 32 72 52 C54 76 26 78 16 58 Z" fill="#ff9a5c"/>
     <path d="M30 42 L44 32 L52 44 Z" fill="#ff7a45"/>
     <path d="M26 62 C40 70 56 66 68 54 C54 64 38 66 26 62 Z" fill="#ffd2b0"/>
     <path d="M52 46 Q57 56 52 66" fill="none" stroke="#e8683a" stroke-width="2.4" stroke-linecap="round"/>
     <circle cx="29" cy="54" r="3.6" fill="#fff"/><circle cx="28.4" cy="54.4" r="2" fill="#14263d"/>`,
  );

/** 岩。 */
export const rockArt = (): string =>
  svg(
    'rock-art',
    `<ellipse cx="50" cy="86" rx="34" ry="7" fill="#0b2a44" opacity=".26"/>
     <path d="M14 82 C10 62 18 38 34 28 C44 18 66 18 76 30 C90 42 92 66 86 82 C70 90 30 90 14 82 Z" fill="#7f93aa"/>
     <path d="M34 28 C44 18 66 18 76 30 C66 38 44 40 30 36 Z" fill="#f3fbff"/>
     <path d="M14 82 C10 62 18 46 26 40 C26 58 34 72 52 84 C38 88 24 86 14 82 Z" fill="#657a92"/>
     <path d="M62 44 C74 50 82 62 80 76" fill="none" stroke="#a9bacb" stroke-width="3" stroke-linecap="round" opacity=".8"/>
     <path d="M40 56 L48 66 M48 66 L44 76" fill="none" stroke="#566a82" stroke-width="2.4" stroke-linecap="round"/>`,
  );

/** 氷穴（ゴール）。 */
export const holeArt = (): string =>
  svg(
    'hole-art',
    `<ellipse cx="50" cy="56" rx="40" ry="34" fill="#bfe6f5"/>
     <ellipse cx="50" cy="56" rx="34" ry="28" fill="#5aaed2"/>
     <ellipse cx="50" cy="58" rx="29" ry="23" fill="#0f3a63"/>
     <ellipse cx="50" cy="62" rx="20" ry="14" fill="#0a2a4a"/>
     <path d="M30 50 Q50 40 70 50" fill="none" stroke="#7fd0f0" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>
     <path d="M14 46 L22 40 M86 46 L78 40 M50 22 L50 14" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/>`,
  );
