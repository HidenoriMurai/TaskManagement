import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { deleteCard, updateCard } from '../api/client';
import type { Card, CardContent, TaskList } from '../api/types';
import { isComposing } from '../utils/keyboard';
import { checkName } from '../utils/validate';
import { DescriptionField, DueDateField, LabelField, PriorityField } from './CardFields';
import fields from './CardFields.module.css';
import styles from './CardForm.module.css';
import ConfirmDeleteDialog from './ConfirmDeleteDialog';
import Message from './Message';
import Modal from './Modal';

function toContent(card: Card): CardContent {
  return {
    title: card.title,
    description: card.description,
    dueDate: card.dueDate,
    priority: card.priority,
    labelIds: card.labels.map((label) => label.id),
  };
}

type Props = {
  card: Card;
  list: TaskList;
  onClose: () => void;
};

/**
 * S-3 タスク詳細の小窓。保存ボタンはなく、変えたその場で保存する (N-02)。
 * タイトルと説明は、入力欄の外へ移ったときに保存する。
 */
export default function CardDetailDialog({ card, list, onClose }: Props) {
  /** 保存する内容。API には、毎回この全体を送る */
  const [content, setContent] = useState(() => toContent(card));
  // 続けて操作しても最新の内容に重ねられるように、同じものを ref にも持つ
  const latest = useRef(content);
  // 入力中の文字
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description ?? '');
  const [dueDate, setDueDate] = useState(card.dueDate ?? '');
  const [problem, setProblem] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  /** 最後の保存が成功したか */
  const lastSave = useRef(Promise.resolve(true));

  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (next: CardContent) => updateCard(card.id, next),
    // 1 件ずつ順番に送る。後の内容が、前の内容で上書きされないようにする
    scope: { id: `card-${card.id}` },
    // 返ってきたタスクで、ボード画面の表示もすぐに変える
    onSuccess: (saved) => {
      queryClient.setQueryData<Card[]>(['cards', list.id], (cards) =>
        cards?.map((other) => (other.id === saved.id ? saved : other)),
      );
    },
  });

  function send(next: CardContent) {
    lastSave.current = mutation.mutateAsync(next).then(
      () => true,
      () => false,
    );
  }

  function save(change: Partial<CardContent>) {
    latest.current = { ...latest.current, ...change };
    setContent(latest.current);
    send(latest.current);
  }

  function commitTitle() {
    const value = title.trim();
    const found = checkName('タイトル', value);
    if (found !== null) {
      setTitle(latest.current.title);
      setProblem(`変更していません。${found}`);
      return;
    }
    setProblem(null);
    setTitle(value);
    if (value !== latest.current.title) {
      save({ title: value });
    }
  }

  function commitDescription() {
    const value = description.trim() === '' ? null : description;
    if (value !== latest.current.description) {
      save({ description: value });
    }
  }

  function changeDueDate(value: string) {
    setDueDate(value);
    // 年を手で入力している途中 (0002 年など) は、保存しない
    const complete = value === '' || value >= '1000';
    if (complete && (value || null) !== latest.current.dueDate) {
      save({ dueDate: value || null });
    }
  }

  /** 入力中の内容を保存してから閉じる。保存できなければ、開いたままにする。 */
  async function close() {
    // 入力欄から離れると、その内容が保存される
    const leaveField = () => (document.activeElement as HTMLElement | null)?.blur();
    let waited: Promise<boolean>;
    let succeeded: boolean;
    leaveField();
    // 待つ間にも変更できるので、新しい保存がなくなるまで待つ
    do {
      waited = lastSave.current;
      succeeded = await waited;
      leaveField();
    } while (waited !== lastSave.current);
    if (succeeded) {
      onClose();
    }
  }

  return (
    <>
      <Modal
        heading={`「${list.name}」のタスク`}
        onRequestClose={() => void close()}
        onClose={onClose}
      >
        <div className={styles.form}>
          <input
            className={fields.title}
            aria-label="タイトル"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onBlur={commitTitle}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !isComposing(event)) {
                commitTitle();
              }
            }}
          />
          {problem && <Message error>{problem}</Message>}

          <LabelField labelIds={content.labelIds} onChange={(labelIds) => save({ labelIds })} />
          <DueDateField value={dueDate} onChange={changeDueDate} />
          <PriorityField value={content.priority} onChange={(priority) => save({ priority })} />
          <DescriptionField
            value={description}
            onChange={setDescription}
            onBlur={commitDescription}
          />

          {mutation.isError && (
            <>
              <Message error>保存できませんでした。</Message>
              <div className={styles.buttons}>
                <button type="button" onClick={onClose}>
                  保存せずに閉じる
                </button>
                <button type="button" className="primary" onClick={() => send(latest.current)}>
                  もう一度保存
                </button>
              </div>
            </>
          )}

          <button type="button" className={styles.delete} onClick={() => setDeleting(true)}>
            タスクを削除
          </button>
        </div>
      </Modal>
      {/* 中に入れると、確認を閉じる操作が詳細の小窓にも伝わるので、外に置く */}
      {deleting && (
        <ConfirmDeleteDialog
          question={`「${content.title}」を削除しますか？`}
          remove={() => deleteCard(card.id)}
          queryKey={['cards', list.id]}
          scope={`card-${card.id}`}
          onCancel={() => setDeleting(false)}
          onDeleted={onClose}
        />
      )}
    </>
  );
}
