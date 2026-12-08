import { useSyncExternalStore } from 'react';

/** 今日の日付を、API と同じ「2026-12-08」の形で返す (PC の時刻を使う)。 */
function today(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/** 1 分ごとに、日付が変わっていないかを確かめる。 */
function watchDate(onChange: () => void) {
  const timer = setInterval(onChange, 60_000);
  return () => clearInterval(timer);
}

/** 今日の日付。画面を開いたまま日付が変わると、使っている部品を表示し直す。 */
export function useToday(): string {
  return useSyncExternalStore(watchDate, today);
}

/** 期限日の翌日からが期限切れ (F-32)。同じ形の日付は、文字の順がそのまま日付の順になる。 */
export function isOverdue(dueDate: string, now: string): boolean {
  return dueDate < now;
}
