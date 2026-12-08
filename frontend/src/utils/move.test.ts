import { describe, expect, it } from 'vitest';
import type { Card } from '../api/types';
import { type CardsByList, findCard, moveCard } from './move';

function card(id: number, listId: number): Card {
  return {
    id,
    listId,
    title: `タスク ${id}`,
    description: null,
    dueDate: null,
    priority: null,
    position: 0,
    labels: [],
  };
}

const cards: CardsByList = { 1: [card(1, 1), card(2, 1), card(3, 1)], 2: [card(4, 2)], 3: [] };

const ids = (moved: CardsByList) =>
  Object.values(moved).map((items) => items.map((item) => item.id));

describe('タスクの移動', () => {
  it.each([
    [1, 2, [2, 3, 1]],
    [3, 0, [3, 1, 2]],
    [2, 1, [1, 2, 3]],
  ])('リスト内で、タスク %i を %i 番目へ移す', (cardId, index, expected) => {
    expect(ids(moveCard(cards, cardId, 1, index))).toEqual([expected, [4], []]);
  });

  it('別のリストの指定した位置へ移し、所属を変える', () => {
    const moved = moveCard(cards, 2, 2, 0);

    expect(ids(moved)).toEqual([[1, 3], [2, 4], []]);
    expect(findCard(moved, 2)).toMatchObject({ listId: 2, index: 0, card: { listId: 2 } });
  });

  it('空のリストへ移す', () => {
    expect(ids(moveCard(cards, 4, 3, 0))).toEqual([[1, 2, 3], [], [4]]);
  });

  it('読み込めていないリストへは移さない', () => {
    expect(moveCard(cards, 1, 9, 0)).toBe(cards);
  });

  it('元の並びは書き換えない', () => {
    moveCard(cards, 1, 2, 0);

    expect(ids(cards)).toEqual([[1, 2, 3], [4], []]);
  });
});
