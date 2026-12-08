import type { Card } from '../api/types';
import { isOverdue, useToday } from '../utils/date';
import { LABEL_NAMES, PRIORITY_NAMES } from '../utils/names';
import styles from './TaskCard.module.css';

/** ボード画面のタスク 1 件。ラベル、タイトル、優先度、期限を表示し (F-34)、押すと詳細を開く。 */
export default function TaskCard({ card, onOpen }: { card: Card; onOpen: () => void }) {
  const { labels, priority, dueDate } = card;
  const today = useToday();
  const overdue = dueDate !== null && isOverdue(dueDate, today);

  return (
    // カードのどこを押しても開く。キーボードでは、タイトルのボタンで開く
    <article className={styles.card} onClick={onOpen}>
      {labels.length > 0 && (
        <div className={styles.labels}>
          {labels.map((label) => (
            <span
              key={label.id}
              className={`${styles.label} ${styles[label.color]}`}
              role="img"
              aria-label={`${LABEL_NAMES[label.color]}のラベル`}
              title={LABEL_NAMES[label.color]}
            />
          ))}
        </div>
      )}
      <button type="button" className={styles.title}>
        {card.title}
      </button>
      {(priority || dueDate) && (
        <div className={styles.meta}>
          {/* 期限を左、優先度を右に置く (画面設計 S-2) */}
          {dueDate && (
            <span
              className={overdue ? styles.overdue : styles.due}
              title={overdue ? '期限を過ぎています' : undefined}
            >
              期限 {dueDate.slice(5).replace('-', '/')}
            </span>
          )}
          {/* 色と文字の両方で見分けられるようにする (F-35) */}
          {priority && (
            <span className={`${styles.priority} ${styles[priority]}`}>
              優先度 {PRIORITY_NAMES[priority]}
            </span>
          )}
        </div>
      )}
    </article>
  );
}
