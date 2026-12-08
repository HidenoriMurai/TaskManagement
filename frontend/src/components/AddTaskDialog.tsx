import { useEffect, useId, useRef } from 'react';
import { createCard } from '../api/client';
import type { TaskList } from '../api/types';
import styles from './AddTaskDialog.module.css';
import NameForm from './NameForm';

/**
 * S-5 タスク追加の小窓。追加するか、キャンセルすると閉じる。
 * 段階 1 で入力できるのは、タイトルだけ。
 */
export default function AddTaskDialog({ list, onClose }: { list: TaskList; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const headingId = useId();

  // showModal で開くと、後ろの画面が操作できなくなる
  useEffect(() => {
    if (!dialog.current?.open) {
      dialog.current?.showModal();
      // そのままだと「×」が選ばれるので、すぐ入力できるように入力欄を選ぶ
      dialog.current?.querySelector('input')?.focus();
    }
  }, []);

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
      <NameForm
        label="タイトル"
        placeholder="タイトルを入力"
        submitLabel="追加"
        save={(title) => createCard(list.id, title)}
        queryKey={['cards', list.id]}
        onSaved={onClose}
      >
        <button type="button" onClick={onClose}>
          キャンセル
        </button>
      </NameForm>
    </dialog>
  );
}
