import { defineConfig } from 'vite';

// GitHub Pages のプロジェクトページは /penguin-slide/ 配下。本番ビルドだけベースパスを付ける。
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/penguin-slide/' : '/',
}));
