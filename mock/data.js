// 最初に表示する例のデータ。項目名は docs/data.md に合わせています。
// 保存はしないので、再読み込みするとこの内容に戻ります。

// 今日から days 日後の日付を "2026-12-07" の形で返す
function dateFromToday(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

const LABELS = [
  { id: 1, color: 'red', name: '赤' },
  { id: 2, color: 'orange', name: '橙' },
  { id: 3, color: 'yellow', name: '黄' },
  { id: 4, color: 'green', name: '緑' },
  { id: 5, color: 'blue', name: '青' },
  { id: 6, color: 'purple', name: '紫' },
];

const PRIORITIES = [
  { value: 'high', name: '高' },
  { value: 'medium', name: '中' },
  { value: 'low', name: '低' },
];

// boards は作成順に並んでいます。
// ラベルの割り当ては、モックでは card_labels を使わず、カードの label_ids に持たせています。
const db = {
  boards: [
    { id: 1, name: '個人開発' },
    { id: 2, name: '引っ越し' },
    { id: 3, name: '資格の勉強' },
  ],
  lists: [
    { id: 11, board_id: 1, name: '未着手', position: 0 },
    { id: 12, board_id: 1, name: '作業中', position: 1 },
    { id: 13, board_id: 1, name: '完了', position: 2 },
    { id: 14, board_id: 2, name: 'やること', position: 0 },
    { id: 15, board_id: 2, name: '完了', position: 1 },
  ],
  cards: [
    { id: 101, list_id: 11, title: '画面設計をする', description: '', due_date: dateFromToday(3), priority: 'medium', position: 0, label_ids: [5] },
    { id: 102, list_id: 11, title: '技術を選ぶ', description: '', due_date: null, priority: 'low', position: 1, label_ids: [] },
    { id: 103, list_id: 12, title: '要件定義書を書く', description: '目的、画面、機能、データをまとめる。', due_date: dateFromToday(-3), priority: 'high', position: 0, label_ids: [1, 4] },
    { id: 104, list_id: 13, title: 'リポジトリを作る', description: '', due_date: null, priority: null, position: 0, label_ids: [4] },
    { id: 105, list_id: 14, title: '引っ越し業者に見積もりを頼む', description: '', due_date: dateFromToday(0), priority: 'high', position: 0, label_ids: [2] },
    { id: 106, list_id: 14, title: '住所変更の手続きを調べる', description: '', due_date: dateFromToday(14), priority: null, position: 1, label_ids: [] },
  ],
};
