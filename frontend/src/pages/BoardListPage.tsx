import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { createBoard, deleteBoard, getBoards } from '../api/client';
import type { Board } from '../api/types';
import ConfirmDeleteDialog from '../components/ConfirmDeleteDialog';
import Header from '../components/Header';
import Message from '../components/Message';
import NameForm from '../components/NameForm';
import styles from './BoardListPage.module.css';

/** S-1 ボード一覧。 */
export default function BoardListPage() {
  const { data: boards, isError } = useQuery({ queryKey: ['boards'], queryFn: getBoards });
  /** 削除の確認をしているボード */
  const [deleting, setDeleting] = useState<Board | null>(null);
  const queryClient = useQueryClient();

  async function remove(boardId: number) {
    await deleteBoard(boardId);
    // 「戻る」でそのボードを開いても、削除前の内容が出ないようにする
    queryClient.removeQueries({ queryKey: ['boards', boardId] });
  }

  return (
    <>
      <Header>
        <span className={styles.appTitle}>タスク管理</span>
      </Header>
      <main className={styles.page}>
        <h1 className={styles.heading}>ボード一覧</h1>
        <div className={styles.create}>
          <NameForm
            label="ボード名"
            placeholder="新しいボード名を入力"
            submitLabel="作成"
            save={createBoard}
            queryKey={['boards']}
          />
        </div>
        {!boards ? (
          <Message error={isError}>
            {isError ? 'ボードを取得できませんでした。' : '読み込み中…'}
          </Message>
        ) : boards.length === 0 ? (
          <Message>ボードがありません。</Message>
        ) : (
          <ul className={styles.tiles}>
            {boards.map((board) => (
              <li key={board.id} className={styles.tile}>
                <Link to={`/boards/${board.id}`} className={styles.link}>
                  {board.name}
                </Link>
                <button
                  type="button"
                  className={styles.delete}
                  aria-label={`「${board.name}」ボードを削除`}
                  onClick={() => setDeleting(board)}
                >
                  削除
                </button>
              </li>
            ))}
          </ul>
        )}
        {deleting && (
          <ConfirmDeleteDialog
            question={`「${deleting.name}」ボードを削除しますか？`}
            warning="中のリストとタスクも、すべて削除されます。"
            remove={() => remove(deleting.id)}
            queryKey={['boards']}
            onCancel={() => setDeleting(null)}
            onDeleted={() => setDeleting(null)}
          />
        )}
      </main>
    </>
  );
}
