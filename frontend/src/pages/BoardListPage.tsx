import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { getBoards } from '../api/client';
import Header from '../components/Header';
import Message from '../components/Message';
import styles from './BoardListPage.module.css';

/** S-1 ボード一覧。 */
export default function BoardListPage() {
  const { data: boards, isError } = useQuery({ queryKey: ['boards'], queryFn: getBoards });

  return (
    <>
      <Header>
        <span className={styles.appTitle}>タスク管理</span>
      </Header>
      <main className={styles.page}>
        <h1 className={styles.heading}>ボード一覧</h1>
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
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
