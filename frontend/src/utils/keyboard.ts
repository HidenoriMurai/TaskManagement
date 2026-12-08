import type { KeyboardEvent as ReactKeyboardEvent } from 'react';

/** 日本語の変換中かどうか。変換を決める Enter や取り消す Esc を、画面の操作にしないために使う。 */
export function isComposing(event: KeyboardEvent | ReactKeyboardEvent): boolean {
  const native = 'nativeEvent' in event ? event.nativeEvent : event;
  // keyCode 229 は、Safari が変換を決めた Enter で返す値
  return native.isComposing || event.keyCode === 229;
}
