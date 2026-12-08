import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { createCard } from '../api/client';
import type { CardContent, Priority, TaskList } from '../api/types';
import { checkName } from '../utils/validate';
import { DescriptionField, DueDateField, LabelField, PriorityField } from './CardFields';
import fields from './CardFields.module.css';
import styles from './CardForm.module.css';
import Message from './Message';
import Modal from './Modal';

/** S-5 タスク追加の小窓。追加するか、キャンセルすると閉じる (F-21)。 */
export default function AddTaskDialog({ list, onClose }: { list: TaskList; onClose: () => void }) {
  const [title, setTitle] = useState('');
  const [labelIds, setLabelIds] = useState<number[]>([]);
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<Priority | null>(null);
  const [description, setDescription] = useState('');
  const [problem, setProblem] = useState<string | null>(null);

  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (card: CardContent) => createCard(list.id, card),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['cards', list.id] });
      onClose();
    },
  });

  function submit() {
    // 保存中にもう一度押しても、二重に登録しない
    if (mutation.isPending) {
      return;
    }
    const found = checkName('タイトル', title.trim());
    setProblem(found);
    mutation.reset();
    if (found === null) {
      mutation.mutate({
        title: title.trim(),
        description: description.trim() === '' ? null : description,
        dueDate: dueDate === '' ? null : dueDate,
        priority,
        labelIds,
      });
    }
  }

  return (
    <Modal
      heading={`「${list.name}」にタスクを追加`}
      onRequestClose={onClose}
      onClose={onClose}
      focusInput
    >
      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <input
          className={fields.title}
          aria-label="タイトル"
          placeholder="タイトルを入力"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        {problem && <Message error>{problem}</Message>}

        <LabelField labelIds={labelIds} onChange={setLabelIds} />
        <DueDateField value={dueDate} onChange={setDueDate} />
        <PriorityField value={priority} onChange={setPriority} />
        <DescriptionField value={description} onChange={setDescription} />

        {mutation.isError && <Message error>保存できませんでした。</Message>}
        <div className={styles.buttons}>
          <button type="button" onClick={onClose}>
            キャンセル
          </button>
          <button type="submit" className="primary" disabled={mutation.isPending}>
            追加
          </button>
        </div>
      </form>
    </Modal>
  );
}
