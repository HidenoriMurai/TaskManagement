import { act, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Card } from '../api/types';
import TaskCard from './TaskCard';

const card: Card = {
  id: 1,
  listId: 1,
  title: '要件定義書を書く',
  description: null,
  dueDate: '2026-12-08',
  priority: null,
  position: 0,
  labels: [],
};

function renderOn(today: Date) {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(today);
  render(<TaskCard card={card} onOpen={() => {}} />);
  return screen.getByText('期限 12/08');
}

describe('期限の表示 (F-32)', () => {
  it('期限日の当日は、期限切れにしない', () => {
    expect(renderOn(new Date(2026, 11, 8, 23, 59)).title).toBe('');
  });

  it('期限日の翌日から、期限切れにする', () => {
    expect(renderOn(new Date(2026, 11, 9, 0, 0)).title).toBe('期限を過ぎています');
  });

  it('開いたまま日付が変わったら、期限切れにする', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 8, 23, 59, 30));
    render(<TaskCard card={card} onOpen={() => {}} />);

    act(() => {
      vi.advanceTimersByTime(60_000);
    });

    expect(screen.getByText('期限 12/08').title).toBe('期限を過ぎています');
  });
});

describe('カードの配置', () => {
  it('期限を左、優先度を右に並べる (画面設計 S-2)', () => {
    render(<TaskCard card={{ ...card, priority: 'high' }} onOpen={() => {}} />);

    const due = screen.getByText('期限 12/08');
    const priority = screen.getByText('優先度 高');

    expect(due.compareDocumentPosition(priority)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });
});
