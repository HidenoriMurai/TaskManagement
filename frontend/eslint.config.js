import js from '@eslint/js';
import tanstackQuery from '@tanstack/eslint-plugin-query';
import reactHooks from 'eslint-plugin-react-hooks';
import { reactRefresh } from 'eslint-plugin-react-refresh';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      // 型の情報も使うチェック。Promise の待ち忘れなどを指摘する
      tseslint.configs.recommendedTypeChecked,
      reactHooks.configs.flat.recommended,
      // データの取得と保存 (TanStack Query) の書き方の間違いを指摘する
      tanstackQuery.configs['flat/recommended'],
      // 保存した内容がすぐ画面に反映される仕組み (Fast Refresh) を壊す書き方を指摘する
      reactRefresh.configs.vite(),
    ],
    languageOptions: {
      parserOptions: {
        // 型の情報を、tsconfig の設定から読み取る
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: ['**/*.test.{ts,tsx}'],
    // テストの偽の fetch は、本物と同じ形 (Promise を返す) にするために async で書く
    rules: { '@typescript-eslint/require-await': 'off' },
  },
]);
