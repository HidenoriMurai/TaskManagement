import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import Message from './Message';
import styles from './NameForm.module.css';

/** 名前やタイトルの長さの上限 (N-04)。サーバー側でも同じ検査をする。 */
const MAX_LENGTH = 100;

type Props = {
  /** 入力する項目の名前。エラーの文章にも使う */
  label: string;
  placeholder: string;
  submitLabel: string;
  /** 入力された文字を保存する処理 */
  save: (value: string) => Promise<unknown>;
  /** 保存した後に取り直すデータ */
  queryKey: QueryKey;
  onSaved?: () => void;
  autoFocus?: boolean;
  /** 保存ボタンの横に並べるもの */
  children?: ReactNode;
};

/** 1 行の入力欄と保存ボタン。ボード、リスト、タスクの登録で使う。 */
export default function NameForm({
  label,
  placeholder,
  submitLabel,
  save,
  queryKey,
  onSaved,
  autoFocus,
  children,
}: Props) {
  const [value, setValue] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: async () => {
      setValue('');
      await queryClient.invalidateQueries({ queryKey });
      onSaved?.();
    },
  });

  function submit() {
    // 保存中にもう一度押しても、二重に登録しない
    if (mutation.isPending) {
      return;
    }
    const name = value.trim();
    const found =
      name === ''
        ? `${label}を入力してください。`
        : name.length > MAX_LENGTH
          ? `${label}は ${MAX_LENGTH} 文字以内で入力してください。`
          : null;
    setProblem(found);
    mutation.reset();
    if (found === null) {
      mutation.mutate(name);
    }
  }

  return (
    <form
      className={styles.form}
      onSubmit={(event) => {
        // ブラウザ標準の送信 (ページの再読み込み) を止める
        event.preventDefault();
        submit();
      }}
    >
      <input
        className={styles.input}
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        autoFocus={autoFocus}
      />
      <div className={styles.buttons}>
        {children}
        <button type="submit" className="primary" disabled={mutation.isPending}>
          {submitLabel}
        </button>
      </div>
      {problem && <Message error>{problem}</Message>}
      {mutation.isError && <Message error>保存できませんでした。</Message>}
    </form>
  );
}
