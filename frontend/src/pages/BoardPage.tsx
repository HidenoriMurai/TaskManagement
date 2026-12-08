import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { ApiError, getBoard, updateBoard } from '../api/client';
import AddList from '../components/AddList';
import EditableName from '../components/EditableName';
import Header from '../components/Header';
import ListColumn from '../components/ListColumn';
import Message from '../components/Message';
import styles from './BoardPage.module.css';

/** S-2 ボード画面。 */
export default function BoardPage() {
  const boardId = Number(useParams().boardId);
  const validId = Number.isInteger(boardId) && boardId > 0;
  const { data: board, error } = useQuery({
    queryKey: ['boards', boardId],
    queryFn: () => getBoard(boardId),
    enabled: validId,
  });
  const notFound = !validId || (error instanceof ApiError && error.status === 404);

  return (
    <>
      <Header>
        <Link to="/" className={styles.back}>
          ← 一覧へ戻る
        </Link>
        {board && (
          <EditableName
            key={board.id}
            as="h1"
            className={styles.boardName}
            label="ボード名"
            value={board.name}
            save={(name) => updateBoard(board.id, name)}
            queryKey={['boards']}
          />
        )}
      </Header>
      <main className={styles.page}>
        {notFound ? (
          <Message error>ボードが見つかりません。</Message>
        ) : !board ? (
          <Message error={error !== null}>
            {error ? 'ボードを取得できませんでした。' : '読み込み中…'}
          </Message>
        ) : (
          <>
            {board.lists.length === 0 && <Message>リストがありません。</Message>}
            {board.lists.map((list) => (
              <ListColumn key={list.id} boardId={board.id} list={list} />
            ))}
            {/* key を付けて、別のボードへ移ったら入力中の内容を捨てる */}
            <AddList key={board.id} boardId={board.id} />
          </>
        )}
      </main>
    </>
  );
}
