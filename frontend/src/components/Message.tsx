import type { ReactNode } from 'react';
import styles from './Message.module.css';

/** 読み込み中、データなし、エラーを文章で伝える。 */
export default function Message({
  children,
  error = false,
}: {
  children: ReactNode;
  error?: boolean;
}) {
  return (
    <p className={error ? styles.error : styles.message} role={error ? 'alert' : undefined}>
      {children}
    </p>
  );
}
