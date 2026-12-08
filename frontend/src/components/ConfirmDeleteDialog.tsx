import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query';
import styles from './CardForm.module.css';
import Message from './Message';
import Modal from './Modal';

type Props = {
  /** 確認の文章 */
  question: string;
  /** 中身も一緒に消える場合の注意 (N-03) */
  warning?: string;
  /** 削除する処理 */
  remove: () => Promise<unknown>;
  /** 削除した後に取り直すデータ */
  queryKey: QueryKey;
  /** 同じ名前の保存が残っていれば、終わってから削除する */
  scope?: string;
  /** キャンセルして閉じるとき */
  onCancel: () => void;
  /** 削除できて、データを取り直した後 */
  onDeleted: () => void;
};

/** S-4 削除確認の小窓。「削除する」を押すまで、何も消さない (N-03)。 */
export default function ConfirmDeleteDialog({
  question,
  warning,
  remove,
  queryKey,
  scope,
  onCancel,
  onDeleted,
}: Props) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: remove,
    scope: scope ? { id: scope } : undefined,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey });
      onDeleted();
    },
  });

  return (
    <Modal
      heading="削除の確認"
      // 削除している間は取り消せないので、閉じない
      onRequestClose={() => {
        if (!mutation.isPending) {
          onCancel();
        }
      }}
      onClose={onCancel}
    >
      <div className={styles.form}>
        <p className={styles.question}>{question}</p>
        {warning && <p>{warning}</p>}
        <p>この操作は元に戻せません。</p>
        {mutation.isError && <Message error>削除できませんでした。</Message>}
        <div className={styles.buttons}>
          <button type="button" onClick={onCancel} disabled={mutation.isPending}>
            キャンセル
          </button>
          <button
            type="button"
            className="danger"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
          >
            削除する
          </button>
        </div>
      </div>
    </Modal>
  );
}
