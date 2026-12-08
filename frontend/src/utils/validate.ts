/** 名前やタイトルの長さの上限 (N-04)。サーバー側でも同じ検査をする。 */
const MAX_LENGTH = 100;

/** 名前やタイトルを検査する。問題があれば、表示する文章を返す。value は、前後の空白を除いたもの。 */
export function checkName(label: string, value: string): string | null {
  if (value === '') {
    return `${label}を入力してください。`;
  }
  if (value.length > MAX_LENGTH) {
    return `${label}は ${MAX_LENGTH} 文字以内で入力してください。`;
  }
  return null;
}
