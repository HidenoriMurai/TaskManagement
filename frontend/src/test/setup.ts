import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// テストごとに、表示した画面と差し替えたものを元に戻す
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
