# ペンギンすべり

氷の盤をペンギンが「止まるまで」すべる。魚を全部集めて、最後に氷穴で止まるパズル。

- 公開: https://masato-masa.github.io/penguin-slide/
- 規則: スワイプ（7px 以上）か矢印キーで向きを決める。岩・盤のふちにぶつかるまで止まらない。魚は通過で取れる。氷穴は「止まった」ときだけ入れる。★は par 以内で 3、+2 以内で 2。
- 面: 8 ワールド × 5 面 = 40 面。`npm run levels`（手筋を先に決めて岩を足す → BFS で par・最少の解 1 通りだけ採用）→ `npm test`（全面の再検証）。
- 絵: コード製の SVG（`src/ui/sprites.ts`）。ChatGPT で作り直す場合は mirror-glow の `scripts/build-art.mjs` と同じ流儀。
- `npm run dev` / `npm run build` / `npm run deploy`
