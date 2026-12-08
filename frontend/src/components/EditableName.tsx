import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { isComposing } from '../utils/keyboard';
import { checkName } from '../utils/validate';
import styles from './EditableName.module.css';
import Message from './Message';

type Props = {
  /** 見出しの種類 */
  as: 'h1' | 'h2';
  id?: string;
  className: string;
  /** 項目の名前。入力欄の名前とエラーの文章に使う */
  label: string;
  value: string;
  /** 入力された名前を保存する処理 */
  save: (value: string) => Promise<unknown>;
  /** 保存した後に取り直すデータ */
  queryKey: QueryKey;
};

/**
 * 押すと入力欄になる見出し (F-03、F-12)。
 * Enter か入力欄の外を押すと保存し (N-02)、Esc で取り消す。
 */
export default function EditableName({
  as: Heading,
  id,
  className,
  label,
  value,
  save,
  queryKey,
}: Props) {
  /** 入力中の文字。null は、入力欄を開いていない状態 */
  const [draft, setDraft] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  // 入力欄が消えるときの blur などで、二重に保存しないための目印
  const editing = useRef(false);
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey });
      setDraft(null);
    },
    // 失敗したら入力欄を残して、もう一度保存できるようにする (N-06)
    onError: () => {
      editing.current = true;
    },
  });

  function open() {
    editing.current = true;
    setProblem(null);
    mutation.reset();
    setDraft(value);
  }

  function close() {
    editing.current = false;
    mutation.reset();
    setDraft(null);
  }

  /** leaving は、入力欄の外へ移ったかどうか。 */
  function commit(leaving: boolean) {
    if (!editing.current || draft === null) {
      return;
    }
    const name = draft.trim();
    const found = checkName(label, name);
    if (found !== null) {
      if (leaving) {
        close();
        setProblem(`変更していません。${found}`);
      } else {
        setProblem(found);
      }
      return;
    }
    setProblem(null);
    if (name === value) {
      close();
      return;
    }
    editing.current = false;
    mutation.mutate(name);
  }

  return (
    <div className={styles.box}>
      <Heading id={id} className={className}>
        {draft === null ? (
          <button type="button" className={styles.name} title={`${label}を変更`} onClick={open}>
            {value}
          </button>
        ) : (
          <input
            className={styles.input}
            aria-label={label}
            value={draft}
            readOnly={mutation.isPending}
            autoFocus
            onFocus={(event) => event.target.select()}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={() => commit(true)}
            onKeyDown={(event) => {
              if (isComposing(event)) {
                return;
              }
              if (event.key === 'Enter') {
                commit(false);
              } else if (event.key === 'Escape') {
                setProblem(null);
                close();
              }
            }}
            // 文字を選ぶ操作が、リストのドラッグにならないようにする
            onPointerDown={(event) => event.stopPropagation()}
          />
        )}
      </Heading>
      {problem && <Message error>{problem}</Message>}
      {mutation.isError && <Message error>保存できませんでした。</Message>}
    </div>
  );
}
