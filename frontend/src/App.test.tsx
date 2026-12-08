import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Card } from './api/types';
import App from './App';
import { createQueryClient } from './queryClient';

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

/** API を偽の応答に置き換えて、指定した URL の画面を表示する。登録と変更は失敗する。 */
function renderAt(url: string, bodies: Record<string, unknown> = responses) {
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    if (init?.method) {
      return new Response(null, { status: 500 });
    }
    return path in bodies ? Response.json(bodies[path]) : new Response(null, { status: 404 });
  });
  renderApp(url);
}

/** 登録と変更も受け付ける偽の API で画面を表示し、送られた内容の一覧を返す。 */
function renderWithServer(
  url: string,
  bodies: Record<string, unknown>,
  save: (body: Record<string, unknown>) => void,
) {
  const sent: { path: string; body: Record<string, unknown> }[] = [];
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    if (init?.method) {
      const body = JSON.parse(init.body as string) as Record<string, unknown>;
      sent.push({ path, body });
      save(body);
      return Response.json({}, { status: init.method === 'POST' ? 201 : 200 });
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
  const queryClient = createQueryClient();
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
    const queryClient = createQueryClient();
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

describe('PC がオフラインと判定されているとき', () => {
  afterEach(() => onlineManager.setOnline(true));

  it('通信を保留せず、保存に失敗したことを表示する (N-06)', async () => {
    onlineManager.setOnline(false);
    renderAt('/');

    expect(await screen.findByRole('link', { name: '個人開発' })).toBeDefined();
    type('ボード名', '読書');
    fireEvent.click(screen.getByRole('button', { name: '作成' }));

    expect(await screen.findByText('保存できませんでした。')).toBeDefined();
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

describe('名前の変更', () => {
  /** 名前を押して入力欄を開き、文字を入力して返す。 */
  async function edit(name: string, label: string, value: string) {
    fireEvent.click(await screen.findByRole('button', { name }));
    type(label, value);
    return screen.getByRole('textbox', { name: label });
  }

  it('ボード名は、Enter で保存する', async () => {
    const board = { id: 2, name: '引っ越し', lists: [] };
    const sent = renderWithServer('/boards/2', { '/api/boards/2': board }, (body) => {
      board.name = String(body.name);
    });

    const input = await edit('引っ越し', 'ボード名', ' 新居 ');
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(await screen.findByRole('button', { name: '新居' })).toBeDefined();
    expect(sent).toEqual([{ path: '/api/boards/2', body: { name: '新居' } }]);
  });

  it('リスト名は、入力欄の外へ移ると保存する', async () => {
    const sent = renderWithServer('/boards/1', responses, () => {});

    fireEvent.blur(await edit('未着手', 'リスト名', 'これから'));

    await vi.waitFor(() =>
      expect(sent).toEqual([{ path: '/api/lists/1', body: { name: 'これから' } }]),
    );
  });

  it('日本語の変換を決める Enter では、保存しない', async () => {
    const sent = renderWithServer('/boards/1', responses, () => {});

    const input = await edit('未着手', 'リスト名', 'これから');
    fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 });

    expect(screen.getByRole('textbox', { name: 'リスト名' })).toBeDefined();
    expect(sent).toEqual([]);
  });

  it('Esc で取り消すと、何も送らない', async () => {
    const sent = renderWithServer('/boards/1', responses, () => {});

    fireEvent.keyDown(await edit('未着手', 'リスト名', 'これから'), { key: 'Escape' });

    expect(screen.getByRole('button', { name: '未着手' })).toBeDefined();
    expect(sent).toEqual([]);
  });

  it('空の名前は送らず、元の名前に戻す', async () => {
    const sent = renderWithServer('/boards/1', responses, () => {});

    fireEvent.blur(await edit('未着手', 'リスト名', '　'));

    expect(screen.getByRole('button', { name: '未着手' })).toBeDefined();
    expect(screen.getByRole('alert').textContent).toBe(
      '変更していません。リスト名を入力してください。',
    );
    expect(sent).toEqual([]);
  });

  it('保存に失敗したことを表示し、入力は残す (N-06)', async () => {
    renderAt('/boards/1');

    fireEvent.keyDown(await edit('未着手', 'リスト名', 'これから'), { key: 'Enter' });

    expect(await screen.findByText('保存できませんでした。')).toBeDefined();
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'リスト名' }).value).toBe(
      'これから',
    );
  });
});

describe('タスク詳細', () => {
  async function openDetail() {
    fireEvent.click(await screen.findByRole('button', { name: '画面設計をする' }));
    return within(screen.getByRole('dialog', { name: '「未着手」のタスク' }));
  }

  const current = {
    title: '画面設計をする',
    description: null,
    dueDate: '2026-12-11',
    priority: 'medium',
    labelIds: [5],
  };

  it('今の内容を表示する', async () => {
    renderAt('/boards/1');

    const dialog = await openDetail();

    expect(dialog.getByRole<HTMLInputElement>('textbox', { name: 'タイトル' }).value).toBe(
      '画面設計をする',
    );
    expect(dialog.getByLabelText<HTMLInputElement>('期限').value).toBe('2026-12-11');
    expect(dialog.getByRole<HTMLInputElement>('radio', { name: '中' }).checked).toBe(true);
    expect((await dialog.findByRole<HTMLInputElement>('checkbox', { name: '青' })).checked).toBe(
      true,
    );
  });

  it('変えるたびに、全体の内容を送る (N-02)', async () => {
    const sent = renderWithServer('/boards/1', responses, () => {});

    const dialog = await openDetail();
    fireEvent.click(await dialog.findByRole('checkbox', { name: '赤' }));
    fireEvent.click(dialog.getByRole('radio', { name: '高' }));
    fireEvent.click(dialog.getByRole('button', { name: '解除' }));

    await vi.waitFor(() => expect(sent).toHaveLength(3));
    expect(sent.map((request) => request.path)).toEqual(Array(3).fill('/api/cards/1'));
    expect(sent[0].body).toEqual({ ...current, labelIds: [5, 1] });
    expect(sent[2].body).toEqual({ ...current, labelIds: [5, 1], priority: 'high', dueDate: null });
  });

  it('タイトルと説明は、入力欄の外へ移ると送る', async () => {
    const sent = renderWithServer('/boards/1', responses, () => {});

    const dialog = await openDetail();
    type('タイトル', ' 画面を直す ');
    expect(sent).toEqual([]);
    fireEvent.blur(dialog.getByRole('textbox', { name: 'タイトル' }));
    type('説明', '詳細の画面を足す。');
    fireEvent.blur(dialog.getByRole('textbox', { name: '説明' }));

    await vi.waitFor(() => expect(sent).toHaveLength(2));
    expect(sent[1].body).toEqual({
      ...current,
      title: '画面を直す',
      description: '詳細の画面を足す。',
    });
  });

  it('空のタイトルは送らず、元に戻す', async () => {
    const sent = renderWithServer('/boards/1', responses, () => {});

    const dialog = await openDetail();
    type('タイトル', ' ');
    fireEvent.blur(dialog.getByRole('textbox', { name: 'タイトル' }));

    expect(dialog.getByRole<HTMLInputElement>('textbox', { name: 'タイトル' }).value).toBe(
      '画面設計をする',
    );
    expect(dialog.getByRole('alert').textContent).toContain('変更していません');
    expect(sent).toEqual([]);
  });

  it('「×」を押すと、入力中の内容を保存してから閉じる', async () => {
    const sent = renderWithServer('/boards/1', responses, () => {});

    const dialog = await openDetail();
    dialog.getByRole('textbox', { name: '説明' }).focus();
    type('説明', 'メモ');
    fireEvent.click(dialog.getByRole('button', { name: '閉じる' }));

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(sent[0].body).toEqual({ ...current, description: 'メモ' });
  });

  it('閉じるのを待つ間の変更が失敗したら、閉じない (N-06)', async () => {
    // 変更の応答を、テストから好きな時に返せるようにする
    const replies: ((status: number) => void)[] = [];
    const card = (responses['/api/lists/1/cards'] as Card[])[0];
    vi.stubGlobal('fetch', (path: string, init?: RequestInit) =>
      init?.method
        ? new Promise<Response>((resolve) => {
            replies.push((status) => resolve(Response.json(card, { status })));
          })
        : Promise.resolve(Response.json(responses[path])),
    );
    renderApp('/boards/1');

    const dialog = await openDetail();
    fireEvent.click(dialog.getByRole('radio', { name: '高' }));
    await vi.waitFor(() => expect(replies).toHaveLength(1));
    fireEvent.click(dialog.getByRole('button', { name: '閉じる' }));
    fireEvent.click(dialog.getByRole('radio', { name: '低' }));
    replies[0](200);
    await vi.waitFor(() => expect(replies).toHaveLength(2));
    replies[1](500);

    expect(await dialog.findByText('保存できませんでした。')).toBeDefined();
    expect(screen.getByRole('dialog')).toBeDefined();
  });

  it('保存に失敗したら閉じずに知らせ、保存せずに閉じることもできる (N-06)', async () => {
    renderAt('/boards/1');

    const dialog = await openDetail();
    fireEvent.click(dialog.getByRole('radio', { name: '高' }));
    expect(await dialog.findByText('保存できませんでした。')).toBeDefined();

    fireEvent.click(dialog.getByRole('button', { name: '閉じる' }));
    await Promise.resolve();
    expect(screen.getByRole('dialog')).toBeDefined();

    fireEvent.click(dialog.getByRole('button', { name: '保存せずに閉じる' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('Esc は、ブラウザに任せずに受け取って閉じる', async () => {
    renderWithServer('/boards/1', responses, () => {});
    await openDetail();

    // 小窓の中の何も選ばれていない状態でも、受け取る。false は、ブラウザの動きを止めた印
    expect(fireEvent.keyDown(document.body, { key: 'Escape' })).toBe(false);

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('日本語の変換を取り消す Esc では、閉じない', async () => {
    renderWithServer('/boards/1', responses, () => {});
    await openDetail();

    fireEvent.keyDown(document.body, { key: 'Escape', isComposing: true });
    await Promise.resolve();

    expect(screen.getByRole('dialog')).toBeDefined();
  });

  it('削除確認が重なっているときの Esc は、削除確認だけを閉じる', async () => {
    renderWithServer('/boards/1', responses, () => {});
    const dialog = await openDetail();
    fireEvent.click(dialog.getByRole('button', { name: 'タスクを削除' }));

    fireEvent.keyDown(document.body, { key: 'Escape' });

    await vi.waitFor(() => expect(screen.queryByRole('dialog', { name: '削除の確認' })).toBeNull());
    expect(screen.getByRole('dialog', { name: '「未着手」のタスク' })).toBeDefined();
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

describe('削除', () => {
  /** 削除を受け付ける偽の API で画面を表示し、削除を頼まれた URL の一覧を返す。 */
  function renderForDelete(url: string, remove: (path: string) => void = () => {}) {
    const bodies = structuredClone(responses);
    const deleted: string[] = [];
    vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
      if (init?.method === 'DELETE') {
        deleted.push(path);
        remove(path);
        for (const [key, value] of Object.entries(bodies)) {
          if (path === '/api/boards/2' && key === '/api/boards') {
            bodies[key] = (value as { id: number }[]).filter((board) => board.id !== 2);
          }
          if (path === '/api/lists/1' && key === '/api/boards/1') {
            bodies[key] = { id: 1, name: '個人開発', lists: [{ id: 2, name: '完了' }] };
          }
          if (path === '/api/cards/1' && key === '/api/lists/1/cards') {
            bodies[key] = [];
          }
        }
        return new Response(null, { status: 204 });
      }
      return Response.json(bodies[path]);
    });
    renderApp(url);
    return deleted;
  }

  const confirmation = () => within(screen.getByRole('dialog', { name: '削除の確認' }));

  it('ボードは、確認してから削除する (F-04、N-03)', async () => {
    const deleted = renderForDelete('/');

    fireEvent.click(await screen.findByRole('button', { name: '「引っ越し」ボードを削除' }));
    expect(confirmation().getByText('「引っ越し」ボードを削除しますか？')).toBeDefined();
    expect(confirmation().getByText('中のリストとタスクも、すべて削除されます。')).toBeDefined();
    expect(deleted).toEqual([]);
    fireEvent.click(confirmation().getByRole('button', { name: '削除する' }));

    await vi.waitFor(() => expect(screen.queryByRole('link', { name: '引っ越し' })).toBeNull());
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('link', { name: '個人開発' })).toBeDefined();
    expect(deleted).toEqual(['/api/boards/2']);
  });

  it('キャンセルすると、何も削除しない (N-03)', async () => {
    const deleted = renderForDelete('/');

    fireEvent.click(await screen.findByRole('button', { name: '「引っ越し」ボードを削除' }));
    fireEvent.click(confirmation().getByRole('button', { name: 'キャンセル' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('link', { name: '引っ越し' })).toBeDefined();
    expect(deleted).toEqual([]);
  });

  it('リストは、中のタスクの件数を伝えてから削除する (F-13)', async () => {
    const deleted = renderForDelete('/boards/1');

    const todo = within(await screen.findByRole('region', { name: '未着手' }));
    await todo.findByText('画面設計をする');
    fireEvent.click(todo.getByRole('button', { name: '「未着手」リストを削除' }));
    expect(confirmation().getByText('中のタスク 1 件も削除されます。')).toBeDefined();
    fireEvent.click(confirmation().getByRole('button', { name: '削除する' }));

    await vi.waitFor(() => expect(screen.queryByRole('region', { name: '未着手' })).toBeNull());
    expect(screen.getByRole('region', { name: '完了' })).toBeDefined();
    expect(deleted).toEqual(['/api/lists/1']);
  });

  it('タスクは、詳細から削除する。詳細の小窓も閉じる (F-23)', async () => {
    const deleted = renderForDelete('/boards/1');

    fireEvent.click(await screen.findByText('画面設計をする'));
    fireEvent.click(screen.getByRole('button', { name: 'タスクを削除' }));
    expect(confirmation().getByText('「画面設計をする」を削除しますか？')).toBeDefined();
    fireEvent.click(confirmation().getByRole('button', { name: '削除する' }));

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.queryByText('画面設計をする')).toBeNull();
    expect(deleted).toEqual(['/api/cards/1']);
  });

  it('削除に失敗したことを表示し、何も消さない (N-06)', async () => {
    renderAt('/');

    fireEvent.click(await screen.findByRole('button', { name: '「引っ越し」ボードを削除' }));
    fireEvent.click(confirmation().getByRole('button', { name: '削除する' }));

    expect((await confirmation().findByRole('alert')).textContent).toBe('削除できませんでした。');
    expect(screen.getByRole('link', { name: '引っ越し' })).toBeDefined();
  });
});
