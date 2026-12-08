import type { Card, LabelColor, Priority } from '../api/types';
import { isOverdue } from '../utils/date';
import styles from './TaskCard.module.css';

const LABEL_NAMES: Record<LabelColor, string> = {
  red: '赤',
  orange: '橙',
  yellow: '黄',
  green: '緑',
  blue: '青',
  purple: '紫',
};

const PRIORITY_NAMES: Record<Priority, string> = {
  high: '高',
  medium: '中',
  low: '低',
};

/** ボード画面のタスク 1 件。ラベル、タイトル、優先度、期限を表示する (F-34)。 */
export default function TaskCard({ card }: { card: Card }) {
  const { labels, priority, dueDate } = card;
  const overdue = dueDate !== null && isOverdue(dueDate);

  return (
    <article className={styles.card}>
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
      <div>{card.title}</div>
      {(priority || dueDate) && (
        <div className={styles.meta}>
          {/* 色と文字の両方で見分けられるようにする (F-35) */}
          {priority && (
            <span className={`${styles.priority} ${styles[priority]}`}>
              優先度 {PRIORITY_NAMES[priority]}
            </span>
          )}
          {dueDate && (
            <span
              className={overdue ? styles.overdue : styles.due}
              title={overdue ? '期限を過ぎています' : undefined}
            >
              期限 {dueDate.slice(5).replace('-', '/')}
            </span>
          )}
        </div>
      )}
    </article>
  );
}
