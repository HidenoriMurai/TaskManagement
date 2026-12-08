/** 今日の日付を、API と同じ「2026-12-08」の形で返す (PC の時刻を使う)。 */
function today(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/** 期限日の翌日からが期限切れ (F-32)。同じ形の日付は、文字の順がそのまま日付の順になる。 */
export function isOverdue(dueDate: string): boolean {
  return dueDate < today();
}
