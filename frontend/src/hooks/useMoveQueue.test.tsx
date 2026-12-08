import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useMoveQueue } from './useMoveQueue';

const succeed = () => Promise.resolve();
const fail = () => Promise.reject(new Error('保存の失敗'));

function renderQueue() {
  const queryClient = new QueryClient();
  const onSynced = vi.fn();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useMoveQueue(1, onSynced), { wrapper });
  return { result, onSynced };
}

describe('移動の保存', () => {
  it('先の移動だけが失敗しても、エラーを残す (N-06)', async () => {
    const { result, onSynced } = renderQueue();

    act(() => {
      result.current.send(fail);
      result.current.send(succeed);
    });

    await waitFor(() => expect(onSynced).toHaveBeenCalledTimes(1));
    expect(result.current.failed).toBe(true);
  });

  it('全部が終わった後の移動では、前のエラーを消す', async () => {
    const { result, onSynced } = renderQueue();

    act(() => result.current.send(fail));
    await waitFor(() => expect(onSynced).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(result.current.failed).toBe(true));
    act(() => result.current.send(succeed));

    await waitFor(() => expect(onSynced).toHaveBeenCalledTimes(2));
    expect(result.current.failed).toBe(false);
  });
});
