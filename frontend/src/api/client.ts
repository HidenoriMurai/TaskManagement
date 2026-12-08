import type { Board, BoardDetail, Card } from './types';

/** API がエラーを返したときの例外。status で、見つからない (404) などを区別する。 */
export class ApiError extends Error {
  status: number;

  constructor(status: number) {
    super(`API error: ${status}`);
    this.status = status;
  }
}

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(path);
  if (!response.ok) {
    throw new ApiError(response.status);
  }
  return (await response.json()) as T;
}

export const getBoards = () => getJson<Board[]>('/api/boards');

export const getBoard = (boardId: number) => getJson<BoardDetail>(`/api/boards/${boardId}`);

export const getCards = (listId: number) => getJson<Card[]>(`/api/lists/${listId}/cards`);
