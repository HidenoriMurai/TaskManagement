import { type ReactNode, useEffect, useId, useRef } from 'react';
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

/** 画面の上に出る小窓の枠。タスク追加 (S-5) とタスク詳細 (S-3) で使う。 */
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
