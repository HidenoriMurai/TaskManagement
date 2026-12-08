import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState } from 'react';
import { createCard, getLabels } from '../api/client';
import type { NewCard, Priority, TaskList } from '../api/types';
import { LABEL_NAMES, PRIORITY_NAMES } from '../utils/names';
import { checkName } from '../utils/validate';
import styles from './AddTaskDialog.module.css';
import Message from './Message';

const PRIORITIES: (Priority | null)[] = [null, 'high', 'medium', 'low'];

/** S-5 タスク追加の小窓。追加するか、キャンセルすると閉じる (F-21)。 */
export default function AddTaskDialog({ list, onClose }: { list: TaskList; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const [title, setTitle] = useState('');
  const [labelIds, setLabelIds] = useState<number[]>([]);
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<Priority | null>(null);
  const [description, setDescription] = useState('');
  const [problem, setProblem] = useState<string | null>(null);

  const { data: labels, isError: labelsFailed } = useQuery({
    queryKey: ['labels'],
    queryFn: getLabels,
  });
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (card: NewCard) => createCard(list.id, card),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['cards', list.id] });
      onClose();
    },
  });

  // showModal で開くと、後ろの画面が操作できなくなる
  useEffect(() => {
    if (!dialog.current?.open) {
      dialog.current?.showModal();
      // そのままだと「×」が選ばれるので、すぐ入力できるように入力欄を選ぶ
      dialog.current?.querySelector('input')?.focus();
    }
  }, []);

  function submit() {
    // 保存中にもう一度押しても、二重に登録しない
    if (mutation.isPending) {
      return;
    }
    const found = checkName('タイトル', title.trim());
    setProblem(found);
    mutation.reset();
    if (found === null) {
      mutation.mutate({
        title: title.trim(),
        description: description.trim() === '' ? null : description,
        dueDate: dueDate === '' ? null : dueDate,
        priority,
        labelIds,
      });
    }
  }

  function toggleLabel(id: number) {
    setLabelIds((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]));
  }

  return (
    // Esc キーで閉じたときも、onClose が呼ばれる
    <dialog ref={dialog} className={styles.dialog} aria-labelledby={headingId} onClose={onClose}>
      <div className={styles.header}>
        <h3 id={headingId} className={styles.heading}>
          「{list.name}」にタスクを追加
        </h3>
        <button type="button" className={styles.close} aria-label="閉じる" onClick={onClose}>
          ×
        </button>
      </div>
      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <input
          className={styles.title}
          aria-label="タイトル"
          placeholder="タイトルを入力"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        {problem && <Message error>{problem}</Message>}

        <fieldset className={styles.field}>
          <legend>ラベル</legend>
          {labels ? (
            labels.map((label) => (
              <label key={label.id} className={`${styles.choice} ${styles[label.color]}`}>
                <input
                  type="checkbox"
                  checked={labelIds.includes(label.id)}
                  onChange={() => toggleLabel(label.id)}
                />
                {LABEL_NAMES[label.color]}
              </label>
            ))
          ) : (
            <Message error={labelsFailed}>
              {labelsFailed ? 'ラベルを取得できませんでした。' : '読み込み中…'}
            </Message>
          )}
        </fieldset>

        <div className={`${styles.field} ${styles.dueDate}`}>
          <label className={styles.caption}>
            期限
            <input
              type="date"
              max="9999-12-31"
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
            />
          </label>
          <button type="button" onClick={() => setDueDate('')}>
            解除
          </button>
        </div>

        <fieldset className={styles.field}>
          <legend>優先度</legend>
          {PRIORITIES.map((value) => (
            <label key={value ?? 'none'} className={`${styles.choice} ${styles[value ?? 'none']}`}>
              <input
                type="radio"
                name="priority"
                checked={priority === value}
                onChange={() => setPriority(value)}
              />
              {value ? PRIORITY_NAMES[value] : 'なし'}
            </label>
          ))}
        </fieldset>

        <label className={styles.description}>
          説明
          <textarea
            rows={5}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </label>

        {mutation.isError && <Message error>保存できませんでした。</Message>}
        <div className={styles.buttons}>
          <button type="button" onClick={onClose}>
            キャンセル
          </button>
          <button type="submit" className="primary" disabled={mutation.isPending}>
            追加
          </button>
        </div>
      </form>
    </dialog>
  );
}
