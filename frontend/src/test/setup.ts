import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// テストごとに、表示した画面と差し替えたものを元に戻す
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

// テスト環境 (jsdom) は <dialog> を開く機能を持たないので、開いた印を付けるだけの代わりを用意する
if (!Object.hasOwn(HTMLDialogElement.prototype, 'showModal')) {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.open = true;
  };
}
