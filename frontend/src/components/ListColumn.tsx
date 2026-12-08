import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { getCards } from '../api/client';
import type { TaskList } from '../api/types';
import AddTaskDialog from './AddTaskDialog';
import styles from './ListColumn.module.css';
import Message from './Message';
import TaskCard from './TaskCard';

/** ボード画面の 1 つの列。このリストのタスクを取得して、上から順に並べる。 */
export default function ListColumn({ list }: { list: TaskList }) {
  const headingId = useId();
  const [adding, setAdding] = useState(false);
  const { data: cards, isError } = useQuery({
    queryKey: ['cards', list.id],
    queryFn: () => getCards(list.id),
  });

  return (
    <section className={styles.list} aria-labelledby={headingId}>
      <h2 id={headingId} className={styles.name}>
        {list.name}
      </h2>
      {!cards ? (
        <Message error={isError}>
          {isError ? 'タスクを取得できませんでした。' : '読み込み中…'}
        </Message>
      ) : cards.length === 0 ? (
        <Message>タスクはありません。</Message>
      ) : (
        <div className={styles.cards}>
          {cards.map((card) => (
            <TaskCard key={card.id} card={card} />
          ))}
        </div>
      )}
      <button type="button" className={styles.add} onClick={() => setAdding(true)}>
        + タスクを追加
      </button>
      {adding && <AddTaskDialog list={list} onClose={() => setAdding(false)} />}
    </section>
  );
}
