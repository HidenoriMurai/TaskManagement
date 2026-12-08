import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { getCards, updateList } from '../api/client';
import type { TaskList } from '../api/types';
import AddTaskDialog from './AddTaskDialog';
import CardDetailDialog from './CardDetailDialog';
import EditableName from './EditableName';
import styles from './ListColumn.module.css';
import Message from './Message';
import TaskCard from './TaskCard';

/** ボード画面の 1 つの列。このリストのタスクを取得して、上から順に並べる。 */
export default function ListColumn({ boardId, list }: { boardId: number; list: TaskList }) {
  const headingId = useId();
  const [adding, setAdding] = useState(false);
  const [openCardId, setOpenCardId] = useState<number | null>(null);
  const { data: cards, isError } = useQuery({
    queryKey: ['cards', list.id],
    queryFn: () => getCards(list.id),
  });
  const openCard = cards?.find((card) => card.id === openCardId);

  return (
    <section className={styles.list} aria-labelledby={headingId}>
      <div className={styles.header}>
        <EditableName
          as="h2"
          id={headingId}
          className={styles.name}
          label="リスト名"
          value={list.name}
          save={(name) => updateList(list.id, name)}
          queryKey={['boards', boardId]}
        />
      </div>
      {!cards ? (
        <Message error={isError}>
          {isError ? 'タスクを取得できませんでした。' : '読み込み中…'}
        </Message>
      ) : cards.length === 0 ? (
        <Message>タスクはありません。</Message>
      ) : (
        <div className={styles.cards}>
          {cards.map((card) => (
            <TaskCard key={card.id} card={card} onOpen={() => setOpenCardId(card.id)} />
          ))}
        </div>
      )}
      <button type="button" className={styles.add} onClick={() => setAdding(true)}>
        + タスクを追加
      </button>
      {adding && <AddTaskDialog list={list} onClose={() => setAdding(false)} />}
      {openCard && (
        <CardDetailDialog
          key={openCard.id}
          card={openCard}
          list={list}
          onClose={() => setOpenCardId(null)}
        />
      )}
    </section>
  );
}
