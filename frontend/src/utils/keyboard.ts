import type { KeyboardEvent } from 'react';

/** 日本語の変換中かどうか。変換を決める Enter を、保存の操作にしないために使う。 */
export function isComposing(event: KeyboardEvent): boolean {
  // keyCode 229 は、Safari が変換を決めた Enter で返す値
  return event.nativeEvent.isComposing || event.keyCode === 229;
}
