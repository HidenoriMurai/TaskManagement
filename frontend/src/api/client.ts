import type { Board, BoardDetail, Card, Label, NewCard, TaskList } from './types';

/** API がエラーを返したときの例外。status で、見つからない (404) などを区別する。 */
export class ApiError extends Error {
  status: number;

  constructor(status: number) {
    super(`API error: ${status}`);
    this.status = status;
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init);
  if (!response.ok) {
    throw new ApiError(response.status);
  }
  return (await response.json()) as T;
}

const getJson = <T>(path: string) => requestJson<T>(path);

const postJson = <T>(path: string, body: unknown) =>
  requestJson<T>(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

export const getBoards = () => getJson<Board[]>('/api/boards');

export const createBoard = (name: string) => postJson<Board>('/api/boards', { name });

export const getBoard = (boardId: number) => getJson<BoardDetail>(`/api/boards/${boardId}`);

export const createList = (boardId: number, name: string) =>
  postJson<TaskList>(`/api/boards/${boardId}/lists`, { name });

export const getCards = (listId: number) => getJson<Card[]>(`/api/lists/${listId}/cards`);

export const createCard = (listId: number, card: NewCard) =>
  postJson<Card>(`/api/lists/${listId}/cards`, card);

export const getLabels = () => getJson<Label[]>('/api/labels');
