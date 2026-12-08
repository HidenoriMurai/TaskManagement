import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

/**
 * 移動の保存を、送った順に 1 件ずつ行う。
 * onSynced は、残りの保存がなくなり、サーバーの並びを取り直した後に呼ぶ。
 * failed は、続けて送った中に 1 件でも失敗があれば true (N-06)。
 */
export function useMoveQueue(boardId: number, onSynced: () => void) {
  const [failed, setFailed] = useState(false);
  const queryClient = useQueryClient();
  /** まだ終わっていない移動の数。 */
  const movesLeft = () => queryClient.isMutating({ mutationKey: ['move'] });

  const mutation = useMutation({
    mutationKey: ['move'],
    mutationFn: (request: () => Promise<unknown>) => request(),
    scope: { id: 'move' },
    // 後の移動が成功しても消えないように、失敗は別に覚えておく
    onError: () => setFailed(true),
    onSettled: async () => {
      // 後の移動が残っている間は、画面の並びをそのままにする (数には自分も含む)
      if (movesLeft() > 1) {
        return;
      }
      // サーバーの並びを取り直す。保存に失敗した場合は、元の並びに戻る
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['boards', boardId] }),
        queryClient.invalidateQueries({ queryKey: ['cards'] }),
      ]);
      // 取り直す間に次の移動が加わっていたら、そのままにする
      if (movesLeft() <= 1) {
        onSynced();
      }
    },
  });

  function send(request: () => Promise<unknown>) {
    // 前の移動がすべて終わっていれば、前のエラー表示を消す
    if (movesLeft() === 0) {
      setFailed(false);
    }
    mutation.mutate(request);
  }

  return { send, failed };
}
