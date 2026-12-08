import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useId, useState } from 'react';
import { deleteList, updateList } from '../api/client';
import type { Card, TaskList } from '../api/types';
import AddTaskDialog from './AddTaskDialog';
import CardDetailDialog from './CardDetailDialog';
import ConfirmDeleteDialog from './ConfirmDeleteDialog';
import EditableName from './EditableName';
import styles from './ListColumn.module.css';
import Message from './Message';
import SortableCard from './SortableCard';

type Props = {
  boardId: number;
  list: TaskList;
  /** このリストのタスク (上から順)。まだ取得できていなければ undefined */
  cards: Card[] | undefined;
  /** タスクの取得に失敗したか */
  failed: boolean;
};

/** リストの削除で、一緒に消えるタスクの注意。件数が分からない場合も、消えることは伝える。 */
function deleteWarning(cards: Card[] | undefined): string | undefined {
  if (cards === undefined) {
    return '中のタスクも削除されます。';
  }
  return cards.length === 0 ? undefined : `中のタスク ${cards.length} 件も削除されます。`;
}

/** ボード画面の 1 つの列。見出しをつかむと、左右に動かせる (F-14)。 */
export default function ListColumn({ boardId, list, cards, failed }: Props) {
  const headingId = useId();
  const [adding, setAdding] = useState(false);
  const [openCardId, setOpenCardId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const openCard = cards?.find((card) => card.id === openCardId);
  const { listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: `list-${list.id}`,
    data: { type: 'list', id: list.id, listId: list.id },
  });

  return (
    <section
      ref={setNodeRef}
      className={isDragging ? `${styles.list} ${styles.dragging}` : styles.list}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      aria-labelledby={headingId}
    >
      <div className={styles.header} {...listeners}>
        <EditableName
          as="h2"
          id={headingId}
          className={styles.name}
          label="リスト名"
          value={list.name}
          save={(name) => updateList(list.id, name)}
          queryKey={['boards', boardId]}
        />
        <button
          type="button"
          className={styles.delete}
          aria-label={`「${list.name}」リストを削除`}
          title="リストを削除"
          onClick={() => setDeleting(true)}
          // 押す操作が、リストのドラッグにならないようにする
          onPointerDown={(event) => event.stopPropagation()}
        >
          ×
        </button>
      </div>
      {!cards ? (
        <Message error={failed}>
          {failed ? 'タスクを取得できませんでした。' : '読み込み中…'}
        </Message>
      ) : (
        <SortableContext
          items={cards.map((card) => `card-${card.id}`)}
          strategy={verticalListSortingStrategy}
        >
          {cards.length === 0 ? (
            <Message>タスクはありません。</Message>
          ) : (
            <div className={styles.cards}>
              {cards.map((card) => (
                <SortableCard key={card.id} card={card} onOpen={() => setOpenCardId(card.id)} />
              ))}
            </div>
          )}
        </SortableContext>
      )}
      <button type="button" className={styles.add} onClick={() => setAdding(true)}>
        + タスクを追加
      </button>
      {/* 小窓は、つかんで動かす部分の外に置く。中の操作がドラッグにならないようにする */}
      {adding && <AddTaskDialog list={list} onClose={() => setAdding(false)} />}
      {deleting && (
        <ConfirmDeleteDialog
          question={`「${list.name}」リストを削除しますか？`}
          warning={deleteWarning(cards)}
          remove={() => deleteList(list.id)}
          queryKey={['boards', boardId]}
          onCancel={() => setDeleting(false)}
          onDeleted={() => setDeleting(false)}
        />
      )}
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
