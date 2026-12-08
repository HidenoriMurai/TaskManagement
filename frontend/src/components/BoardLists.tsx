import {
  closestCenter,
  type CollisionDetection,
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  type DragStartEvent,
  MeasuringStrategy,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { arrayMove, horizontalListSortingStrategy, SortableContext } from '@dnd-kit/sortable';
import { useMutation, useQueries, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { getCards, moveCard as saveCardMove, moveList as saveListMove } from '../api/client';
import type { BoardDetail, TaskList } from '../api/types';
import { type CardsByList, findCard, moveCard } from '../utils/move';
import styles from './BoardLists.module.css';
import ListColumn from './ListColumn';
import TaskCard from './TaskCard';

/** つかんでいるもの。リストとタスクは番号が重なるので、種類と組で扱う。 */
type Item = { type: 'list' | 'card'; id: number; listId: number };

const itemOf = (entry: { data: { current?: unknown } }) => entry.data.current as Item;

/**
 * 重なりの判定。リストは、リストどうしで入れ替える。
 * タスクは、まずポインタの下のリストを決めて、その中でいちばん近いタスクを選ぶ。
 */
const detectCollision: CollisionDetection = (args) => {
  const lists = args.droppableContainers.filter((entry) => itemOf(entry).type === 'list');
  if (itemOf(args.active).type === 'list') {
    return closestCenter({ ...args, droppableContainers: lists });
  }
  const under = pointerWithin({ ...args, droppableContainers: lists });
  if (under.length === 0) {
    return [];
  }
  const listId = Number(String(under[0].id).replace('list-', ''));
  const cards = args.droppableContainers.filter((entry) => {
    const item = itemOf(entry);
    return item.type === 'card' && item.listId === listId;
  });
  return cards.length === 0 ? under : closestCenter({ ...args, droppableContainers: cards });
};

/** ボード画面のリストの並び。ドラッグ＆ドロップを受け持つ (F-14、F-24、F-25)。 */
export default function BoardLists({ board }: { board: BoardDetail }) {
  const queries = useQueries({
    queries: board.lists.map((list) => ({
      queryKey: ['cards', list.id],
      queryFn: () => getCards(list.id),
    })),
  });
  const saved: CardsByList = {};
  board.lists.forEach((list, index) => {
    const data = queries[index].data;
    if (data) {
      saved[list.id] = data;
    }
  });

  const [dragged, setDragged] = useState<Item | null>(null);
  /** タスクをつかんでいる間の並び */
  const [preview, setPreview] = useState<CardsByList | null>(null);
  /** 離した後、保存が終わるまでの間の並び */
  const [pending, setPending] = useState<{ lists?: TaskList[]; cards?: CardsByList }>({});

  const lists = pending.lists ?? board.lists;
  const cards = preview ?? pending.cards ?? saved;

  const queryClient = useQueryClient();
  const move = useMutation({
    mutationKey: ['move'],
    mutationFn: (request: () => Promise<unknown>) => request(),
    // 続けて動かしても、1 件ずつ順番に送る
    scope: { id: 'move' },
    onSettled: async () => {
      // 後の移動が残っている間は、画面の並びをそのままにする
      if (queryClient.isMutating({ mutationKey: ['move'] }) > 1) {
        return;
      }
      // サーバーの並びを取り直す。保存に失敗した場合は、元の並びに戻る
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['boards', board.id] }),
        queryClient.invalidateQueries({ queryKey: ['cards'] }),
      ]);
      setPending({});
    },
  });

  // 少し動かすまではドラッグにしない。クリックで、詳細や名前の変更ができるようにする
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  function reset() {
    setDragged(null);
    setPreview(null);
  }

  function start({ active }: DragStartEvent) {
    const item = itemOf(active);
    setDragged(item);
    if (item.type === 'card') {
      setPreview(cards);
    }
  }

  /** タスクが別のリストに重なったら、そのリストに入れて見せる。 */
  function over({ active, over: target }: DragOverEvent) {
    const item = itemOf(active);
    if (item.type !== 'card' || target === null || preview === null) {
      return;
    }
    const to = itemOf(target);
    const from = findCard(preview, item.id);
    if (from === null || from.listId === to.listId) {
      return;
    }
    let index = preview[to.listId]?.length ?? 0;
    if (to.type === 'card') {
      const rect = active.rect.current.translated;
      const below =
        rect !== null && rect.top + rect.height / 2 > target.rect.top + target.rect.height / 2;
      index = (findCard(preview, to.id)?.index ?? index) + (below ? 1 : 0);
    }
    setPreview(moveCard(preview, item.id, to.listId, index));
  }

  function dropList(id: number, toId: number) {
    const from = lists.findIndex((list) => list.id === id);
    const to = lists.findIndex((list) => list.id === toId);
    if (from < 0 || to < 0 || from === to) {
      return;
    }
    setPending((current) => ({ ...current, lists: arrayMove(lists, from, to) }));
    move.mutate(() => saveListMove(id, to));
  }

  function dropCard(id: number, to: Item) {
    const before = findCard(pending.cards ?? saved, id);
    if (preview === null || before === null) {
      return;
    }
    let next = preview;
    const current = findCard(next, id);
    // 同じリスト内の入れ替えは、離した時点で決める
    if (current !== null && to.type === 'card' && to.listId === current.listId) {
      next = moveCard(next, id, current.listId, findCard(next, to.id)?.index ?? current.index);
    }
    const after = findCard(next, id);
    if (after === null || (after.listId === before.listId && after.index === before.index)) {
      return;
    }
    setPending((value) => ({ ...value, cards: next }));
    move.mutate(() => saveCardMove(id, after.listId, after.index));
  }

  function end({ active, over: target }: DragEndEvent) {
    const item = itemOf(active);
    if (target !== null) {
      if (item.type === 'list') {
        dropList(item.id, itemOf(target).listId);
      } else {
        dropCard(item.id, itemOf(target));
      }
    }
    reset();
  }

  const draggedCard = dragged?.type === 'card' ? findCard(cards, dragged.id)?.card : undefined;
  const draggedList =
    dragged?.type === 'list' ? lists.find((list) => list.id === dragged.id) : undefined;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={detectCollision}
      // 移動中はリストの高さが変わるので、位置を測り直し続ける
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      onDragStart={start}
      onDragOver={over}
      onDragEnd={end}
      onDragCancel={reset}
    >
      <SortableContext
        items={lists.map((list) => `list-${list.id}`)}
        strategy={horizontalListSortingStrategy}
      >
        {lists.map((list) => (
          <ListColumn
            key={list.id}
            boardId={board.id}
            list={list}
            cards={cards[list.id]}
            failed={queries[board.lists.findIndex((other) => other.id === list.id)]?.isError}
          />
        ))}
      </SortableContext>
      {/* ポインタに付いて動く見た目 */}
      <DragOverlay>
        {draggedCard && <TaskCard card={draggedCard} onOpen={() => {}} />}
        {draggedList && <div className={styles.draggedList}>{draggedList.name}</div>}
      </DragOverlay>
      {move.isError && (
        <p className={styles.error} role="alert">
          移動を保存できませんでした。
        </p>
      )}
    </DndContext>
  );
}
