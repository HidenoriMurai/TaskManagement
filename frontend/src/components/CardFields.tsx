import { useQuery } from '@tanstack/react-query';
import { useId } from 'react';
import { getLabels } from '../api/client';
import type { Priority } from '../api/types';
import { LABEL_NAMES, PRIORITY_NAMES } from '../utils/names';
import styles from './CardFields.module.css';
import Message from './Message';

// タスクの入力欄。タスク追加 (S-5) とタスク詳細 (S-3) で使う

const PRIORITIES: (Priority | null)[] = [null, 'high', 'medium', 'low'];

export function LabelField({
  labelIds,
  onChange,
}: {
  labelIds: number[];
  onChange: (labelIds: number[]) => void;
}) {
  const { data: labels, isError } = useQuery({ queryKey: ['labels'], queryFn: getLabels });

  function toggle(id: number) {
    onChange(labelIds.includes(id) ? labelIds.filter((other) => other !== id) : [...labelIds, id]);
  }

  return (
    <fieldset className={styles.field}>
      <legend>ラベル</legend>
      {labels ? (
        labels.map((label) => (
          <label key={label.id} className={`${styles.choice} ${styles[label.color]}`}>
            <input
              type="checkbox"
              checked={labelIds.includes(label.id)}
              onChange={() => toggle(label.id)}
            />
            {LABEL_NAMES[label.color]}
          </label>
        ))
      ) : (
        <Message error={isError}>
          {isError ? 'ラベルを取得できませんでした。' : '読み込み中…'}
        </Message>
      )}
    </fieldset>
  );
}

/** value は「2026-12-31」の形。空文字は「なし」。 */
export function DueDateField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className={`${styles.field} ${styles.dueDate}`}>
      <label className={styles.caption}>
        期限
        <input
          type="date"
          max="9999-12-31"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
      <button type="button" onClick={() => onChange('')}>
        解除
      </button>
    </div>
  );
}

export function PriorityField({
  value,
  onChange,
}: {
  value: Priority | null;
  onChange: (value: Priority | null) => void;
}) {
  // 同じ名前の選択肢は、1 つしか選べない
  const name = useId();

  return (
    <fieldset className={styles.field}>
      <legend>優先度</legend>
      {PRIORITIES.map((choice) => (
        <label key={choice ?? 'none'} className={`${styles.choice} ${styles[choice ?? 'none']}`}>
          <input
            type="radio"
            name={name}
            checked={value === choice}
            onChange={() => onChange(choice)}
          />
          {choice ? PRIORITY_NAMES[choice] : 'なし'}
        </label>
      ))}
    </fieldset>
  );
}

export function DescriptionField({
  value,
  onChange,
  onBlur,
}: {
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
}) {
  return (
    <label className={styles.description}>
      説明
      <textarea
        rows={5}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
      />
    </label>
  );
}
