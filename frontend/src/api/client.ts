import type { Board, BoardDetail, Card, CardContent, Label, TaskList } from './types';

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

/**
 * 削除する。成功の応答 (204) は中身がないので、JSON として読まない。
 * 404 は、すでに消えているということなので、成功とみなす。
 */
async function deleteResource(path: string): Promise<void> {
  const response = await fetch(path, { method: 'DELETE' });
  if (!response.ok && response.status !== 404) {
    throw new ApiError(response.status);
  }
}

const sendJson = <T>(method: 'POST' | 'PUT', path: string, body: unknown) =>
  requestJson<T>(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

const postJson = <T>(path: string, body: unknown) => sendJson<T>('POST', path, body);

const putJson = <T>(path: string, body: unknown) => sendJson<T>('PUT', path, body);

export const getBoards = () => getJson<Board[]>('/api/boards');

export const createBoard = (name: string) => postJson<Board>('/api/boards', { name });

export const getBoard = (boardId: number) => getJson<BoardDetail>(`/api/boards/${boardId}`);

export const updateBoard = (boardId: number, name: string) =>
  putJson<Board>(`/api/boards/${boardId}`, { name });

export const updateList = (listId: number, name: string) =>
  putJson<TaskList>(`/api/lists/${listId}`, { name });

export const deleteBoard = (boardId: number) => deleteResource(`/api/boards/${boardId}`);

export const deleteList = (listId: number) => deleteResource(`/api/lists/${listId}`);

export const deleteCard = (cardId: number) => deleteResource(`/api/cards/${cardId}`);

export const createList = (boardId: number, name: string) =>
  postJson<TaskList>(`/api/boards/${boardId}/lists`, { name });

export const moveList = (listId: number, position: number) =>
  putJson<TaskList>(`/api/lists/${listId}/position`, { position });

export const moveCard = (cardId: number, listId: number, position: number) =>
  putJson<Card>(`/api/cards/${cardId}/position`, { listId, position });

export const getCards = (listId: number) => getJson<Card[]>(`/api/lists/${listId}/cards`);

export const createCard = (listId: number, card: CardContent) =>
  postJson<Card>(`/api/lists/${listId}/cards`, card);

export const updateCard = (cardId: number, card: CardContent) =>
  putJson<Card>(`/api/cards/${cardId}`, card);

export const getLabels = () => getJson<Label[]>('/api/labels');
