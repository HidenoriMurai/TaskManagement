import { useState } from 'react';
import { createList } from '../api/client';
import styles from './AddList.module.css';
import NameForm from './NameForm';

/** ボード画面の右端。「+ リストを追加」を押すと、入力欄が出る (F-11)。 */
export default function AddList({ boardId }: { boardId: number }) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button type="button" className={styles.open} onClick={() => setOpen(true)}>
        + リストを追加
      </button>
    );
  }
  return (
    <div className={styles.panel}>
      <NameForm
        label="リスト名"
        placeholder="リスト名を入力"
        submitLabel="追加"
        save={(name) => createList(boardId, name)}
        queryKey={['boards', boardId]}
        onSaved={() => setOpen(false)}
        autoFocus
      >
        <button type="button" onClick={() => setOpen(false)}>
          キャンセル
        </button>
      </NameForm>
    </div>
  );
}
