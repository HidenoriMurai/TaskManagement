import { QueryClient } from '@tanstack/react-query';

/** データの取得と保存の設定。画面とテストで同じものを使う。 */
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      // 失敗したら、やり直しを繰り返さずに、すぐエラーを表示する。
      // 'always' は、PC がオフラインと判定されても通信を保留しない指定。接続先は自分の PC の中にある (N-06)
      queries: { retry: false, networkMode: 'always' },
      mutations: { networkMode: 'always' },
    },
  });
}
