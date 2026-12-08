import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import App from './App';

const responses: Record<string, unknown> = {
  '/api/boards': [
    { id: 1, name: '個人開発' },
    { id: 2, name: '引っ越し' },
  ],
  '/api/boards/1': {
    id: 1,
    name: '個人開発',
    lists: [
      { id: 1, name: '未着手' },
      { id: 2, name: '完了' },
    ],
  },
  '/api/boards/2': { id: 2, name: '引っ越し', lists: [] },
  '/api/lists/1/cards': [
    {
      id: 1,
      listId: 1,
      title: '画面設計をする',
      description: null,
      dueDate: '2026-12-11',
      priority: 'medium',
      position: 0,
      labels: [{ id: 5, color: 'blue' }],
    },
  ],
  '/api/lists/2/cards': [],
};

/** API を偽の応答に置き換えて、指定した URL の画面を表示する。 */
function renderAt(url: string, bodies: Record<string, unknown> = responses) {
  vi.stubGlobal('fetch', async (path: string) =>
    path in bodies ? Response.json(bodies[path]) : new Response(null, { status: 404 }),
  );
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[url]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('ボード一覧', () => {
  it('ボード名を表示し、押すとボード画面へ移る', async () => {
    renderAt('/');

    fireEvent.click(await screen.findByRole('link', { name: '個人開発' }));

    expect(await screen.findByRole('heading', { name: '個人開発' })).toBeDefined();
  });

  it('ボードがないことを表示する', async () => {
    renderAt('/', { '/api/boards': [] });

    expect(await screen.findByText('ボードがありません。')).toBeDefined();
  });

  it('取得に失敗したことを表示する', async () => {
    vi.stubGlobal('fetch', async () => new Response(null, { status: 500 }));
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <App />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect((await screen.findByRole('alert')).textContent).toContain('取得できませんでした');
  });
});

describe('ボード画面', () => {
  it('リストごとにタスクを表示する', async () => {
    renderAt('/boards/1');

    const todo = within(await screen.findByRole('region', { name: '未着手' }));
    expect(await todo.findByText('画面設計をする')).toBeDefined();
    expect(todo.getByText('優先度 中')).toBeDefined();
    expect(todo.getByText('期限 12/11')).toBeDefined();
    expect(todo.getByRole('img', { name: '青のラベル' })).toBeDefined();

    const done = within(screen.getByRole('region', { name: '完了' }));
    expect(await done.findByText('タスクはありません。')).toBeDefined();
  });

  it('リストがないことを表示する', async () => {
    renderAt('/boards/2');

    expect(await screen.findByText('リストがありません。')).toBeDefined();
  });

  it('存在しないボードは、見つからないことを表示する', async () => {
    renderAt('/boards/999');

    expect((await screen.findByRole('alert')).textContent).toBe('ボードが見つかりません。');
  });

  it('番号でない URL は、見つからないことを表示する', async () => {
    renderAt('/boards/abc');

    expect((await screen.findByRole('alert')).textContent).toBe('ボードが見つかりません。');
  });
});
