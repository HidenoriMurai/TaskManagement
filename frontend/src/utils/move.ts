import type { Card } from '../api/types';

// ドラッグ＆ドロップでの並び順の計算。元の値は書き換えず、新しい値を返す

/** リストの ID ごとの、上から順のタスク。 */
export type CardsByList = Record<number, Card[]>;

/** タスクが、どのリストの何番目 (0 始まり) にあるか。 */
export function findCard(cards: CardsByList, cardId: number) {
  for (const [listId, items] of Object.entries(cards)) {
    const index = items.findIndex((card) => card.id === cardId);
    if (index >= 0) {
      return { listId: Number(listId), index, card: items[index] };
    }
  }
  return null;
}

/** タスクを、指定したリストの index 番目へ移す。移せない場合は、そのまま返す。 */
export function moveCard(
  cards: CardsByList,
  cardId: number,
  toListId: number,
  index: number,
): CardsByList {
  const from = findCard(cards, cardId);
  // まだ読み込めていないリストへは、移せない
  if (from === null || cards[toListId] === undefined) {
    return cards;
  }
  const source = cards[from.listId].filter((card) => card.id !== cardId);
  const target = from.listId === toListId ? source : [...cards[toListId]];
  target.splice(index, 0, { ...from.card, listId: toListId });
  return { ...cards, [from.listId]: source, [toListId]: target };
}
