import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  server: {
    // 自分の PC からの接続だけを受け付ける
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    // /api への通信をバックエンドに中継する。ブラウザからは同じ場所に見えるので、CORS の設定が不要になる
    proxy: {
      '/api': 'http://127.0.0.1:8080',
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
});
