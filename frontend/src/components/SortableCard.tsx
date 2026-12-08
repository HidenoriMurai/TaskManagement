import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Card } from '../api/types';
import styles from './SortableCard.module.css';
import TaskCard from './TaskCard';

/** ドラッグで動かせるタスク (F-24、F-25)。 */
export default function SortableCard({ card, onOpen }: { card: Card; onOpen: () => void }) {
  const { listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: `card-${card.id}`,
    data: { type: 'card', id: card.id, listId: card.listId },
  });

  return (
    <div
      ref={setNodeRef}
      className={isDragging ? `${styles.item} ${styles.dragging}` : styles.item}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...listeners}
    >
      <TaskCard card={card} onOpen={onOpen} />
    </div>
  );
}
