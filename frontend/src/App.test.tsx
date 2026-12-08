import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import type { Card } from './api/types';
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
  '/api/labels': [
    { id: 1, color: 'red' },
    { id: 5, color: 'blue' },
  ],
};

/** API を偽の応答に置き換えて、指定した URL の画面を表示する。登録 (POST) は失敗する。 */
function renderAt(url: string, bodies: Record<string, unknown> = responses) {
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    if (init?.method === 'POST') {
      return new Response(null, { status: 500 });
    }
    return path in bodies ? Response.json(bodies[path]) : new Response(null, { status: 404 });
  });
  renderApp(url);
}

/** 登録 (POST) も受け付ける偽の API で画面を表示し、送られた内容の一覧を返す。 */
function renderWithServer(
  url: string,
  bodies: Record<string, unknown>,
  save: (body: Record<string, unknown>) => void,
) {
  const sent: { path: string; body: Record<string, unknown> }[] = [];
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    if (init?.method === 'POST') {
      const body = JSON.parse(String(init.body)) as Record<string, unknown>;
      sent.push({ path, body });
      save(body);
      return Response.json({}, { status: 201 });
    }
    return Response.json(bodies[path]);
  });
  renderApp(url);
  return sent;
}

function type(label: string, value: string) {
  fireEvent.change(screen.getByRole('textbox', { name: label }), { target: { value } });
}

function renderApp(url: string) {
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

describe('ボードの登録', () => {
  it('入力した名前を送り、一覧に表示する', async () => {
    const boards = [{ id: 1, name: '個人開発' }];
    const sent = renderWithServer('/', { '/api/boards': boards }, (body) => {
      boards.push({ id: 2, name: String(body.name) });
    });

    type('ボード名', '  読書  ');
    fireEvent.click(screen.getByRole('button', { name: '作成' }));

    expect(await screen.findByRole('link', { name: '読書' })).toBeDefined();
    expect(sent).toEqual([{ path: '/api/boards', body: { name: '読書' } }]);
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'ボード名' }).value).toBe('');
  });

  it.each([
    ['　 ', 'ボード名を入力してください。'],
    ['あ'.repeat(101), 'ボード名は 100 文字以内で入力してください。'],
  ])('不正な名前は送らない (%#)', async (name, message) => {
    const sent = renderWithServer('/', { '/api/boards': [] }, () => {});

    type('ボード名', name);
    fireEvent.click(screen.getByRole('button', { name: '作成' }));

    expect(screen.getByRole('alert').textContent).toBe(message);
    expect(sent).toEqual([]);
  });

  it('保存に失敗したことを表示し、入力は残す (N-06)', async () => {
    renderAt('/', { '/api/boards': [] });

    type('ボード名', '読書');
    fireEvent.click(screen.getByRole('button', { name: '作成' }));

    expect(await screen.findByText('保存できませんでした。')).toBeDefined();
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'ボード名' }).value).toBe('読書');
  });
});

describe('リストの登録', () => {
  it('入力した名前を送り、右端に表示する', async () => {
    const lists: { id: number; name: string }[] = [];
    const bodies = {
      '/api/boards/2': { id: 2, name: '引っ越し', lists },
      '/api/lists/9/cards': [],
    };
    const sent = renderWithServer('/boards/2', bodies, (body) => {
      lists.push({ id: 9, name: String(body.name) });
    });

    fireEvent.click(await screen.findByRole('button', { name: '+ リストを追加' }));
    type('リスト名', 'やること');
    fireEvent.click(screen.getByRole('button', { name: '追加' }));

    expect(await screen.findByRole('region', { name: 'やること' })).toBeDefined();
    expect(sent).toEqual([{ path: '/api/boards/2/lists', body: { name: 'やること' } }]);
  });

  it('キャンセルすると、何も送らずに入力欄を閉じる', async () => {
    const sent = renderWithServer('/boards/2', responses, () => {});

    fireEvent.click(await screen.findByRole('button', { name: '+ リストを追加' }));
    type('リスト名', 'やること');
    fireEvent.click(screen.getByRole('button', { name: 'キャンセル' }));

    expect(screen.queryByRole('textbox', { name: 'リスト名' })).toBeNull();
    expect(sent).toEqual([]);
  });
});

describe('タスクの登録', () => {
  /** 「完了」の「+ タスクを追加」を押して、小窓を開く。 */
  async function openDialog() {
    const done = within(await screen.findByRole('region', { name: '完了' }));
    fireEvent.click(done.getByRole('button', { name: '+ タスクを追加' }));
    return within(screen.getByRole('dialog', { name: '「完了」にタスクを追加' }));
  }

  it('入力したタイトルを送り、小窓を閉じて表示する', async () => {
    const cards: Card[] = [];
    const bodies = { ...responses, '/api/lists/2/cards': cards };
    const sent = renderWithServer('/boards/1', bodies, (body) => {
      cards.push({
        id: 7,
        listId: 2,
        title: String(body.title),
        description: null,
        dueDate: null,
        priority: null,
        position: 0,
        labels: [],
      });
    });

    const dialog = await openDialog();
    expect(document.activeElement).toBe(dialog.getByRole('textbox', { name: 'タイトル' }));
    type('タイトル', '荷造りをする');
    fireEvent.click(dialog.getByRole('button', { name: '追加' }));

    expect(await screen.findByText('荷造りをする')).toBeDefined();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(sent).toEqual([
      {
        path: '/api/lists/2/cards',
        body: {
          title: '荷造りをする',
          description: null,
          dueDate: null,
          priority: null,
          labelIds: [],
        },
      },
    ]);
  });

  it('ラベル、期限、優先度、説明文もまとめて送る', async () => {
    const sent = renderWithServer('/boards/1', responses, () => {});

    const dialog = await openDialog();
    type('タイトル', '荷造りをする');
    fireEvent.click(await dialog.findByRole('checkbox', { name: '青' }));
    fireEvent.click(dialog.getByRole('checkbox', { name: '赤' }));
    fireEvent.change(dialog.getByLabelText('期限'), { target: { value: '2026-12-20' } });
    fireEvent.click(dialog.getByRole('radio', { name: '高' }));
    type('説明', '本から詰める。\n箱は 10 個。');
    fireEvent.click(dialog.getByRole('button', { name: '追加' }));

    await vi.waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].body).toEqual({
      title: '荷造りをする',
      description: '本から詰める。\n箱は 10 個。',
      dueDate: '2026-12-20',
      priority: 'high',
      labelIds: [5, 1],
    });
  });

  it('外したラベルと、解除した期限は送らない', async () => {
    const sent = renderWithServer('/boards/1', responses, () => {});

    const dialog = await openDialog();
    type('タイトル', '荷造りをする');
    const red = await dialog.findByRole('checkbox', { name: '赤' });
    fireEvent.click(red);
    fireEvent.click(red);
    fireEvent.change(dialog.getByLabelText('期限'), { target: { value: '2026-12-20' } });
    fireEvent.click(dialog.getByRole('button', { name: '解除' }));
    fireEvent.click(dialog.getByRole('radio', { name: '低' }));
    fireEvent.click(dialog.getByRole('radio', { name: 'なし' }));
    fireEvent.click(dialog.getByRole('button', { name: '追加' }));

    await vi.waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].body).toMatchObject({ dueDate: null, priority: null, labelIds: [] });
  });

  it.each(['キャンセル', '閉じる'])('「%s」を押すと、何も追加しない', async (button) => {
    const sent = renderWithServer('/boards/1', responses, () => {});

    const dialog = await openDialog();
    type('タイトル', '荷造りをする');
    fireEvent.click(dialog.getByRole('button', { name: button }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(sent).toEqual([]);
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
