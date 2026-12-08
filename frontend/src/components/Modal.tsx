import { type ReactNode, useEffect, useId, useRef } from 'react';
import { isComposing } from '../utils/keyboard';
import styles from './Modal.module.css';

type Props = {
  heading: string;
  /** 「×」か Esc キーで、閉じようとしたとき */
  onRequestClose: () => void;
  /** ブラウザが小窓を閉じたとき */
  onClose: () => void;
  /** 開いたときに、最初の入力欄を選ぶ */
  focusInput?: boolean;
  children: ReactNode;
};

/** 画面の上に出る小窓の枠。タスク詳細 (S-3)、削除確認 (S-4)、タスク追加 (S-5) で使う。 */
export default function Modal({
  heading,
  onRequestClose,
  onClose,
  focusInput = false,
  children,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const headingId = useId();

  // showModal で開くと、後ろの画面が操作できなくなる
  useEffect(() => {
    if (!dialog.current?.open) {
      dialog.current?.showModal();
      // そのままだと「×」が選ばれるので、すぐ入力できるように入力欄を選ぶ
      if (focusInput) {
        dialog.current?.querySelector('input')?.focus();
      }
    }
  }, [focusInput]);

  // Chrome は、Esc を続けて押すと、onCancel で止めても閉じてしまう。キーを押した時点で受け取って止める。
  // 小窓の中で何も選ばれていないこともあるので、画面全体で受け取る
  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      const opened = document.querySelectorAll('dialog[open]');
      // 小窓が重なっている場合は、手前 (後に書かれたもの) だけが受け取る
      if (
        event.key !== 'Escape' ||
        isComposing(event) ||
        opened[opened.length - 1] !== dialog.current
      ) {
        return;
      }
      event.preventDefault();
      onRequestClose();
    }
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [onRequestClose]);

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby={headingId}
      onCancel={(event) => {
        event.preventDefault();
        onRequestClose();
      }}
      onClose={onClose}
    >
      <div className={styles.header}>
        <h3 id={headingId} className={styles.heading}>
          {heading}
        </h3>
        <button type="button" className={styles.close} aria-label="閉じる" onClick={onRequestClose}>
          ×
        </button>
      </div>
      {children}
    </dialog>
  );
}
