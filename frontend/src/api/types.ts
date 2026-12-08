// API が返す形。仕様は docs/api.md にある。

export type Board = {
  id: number;
  name: string;
};

export type TaskList = {
  id: number;
  name: string;
};

export type BoardDetail = Board & {
  lists: TaskList[];
};

export type LabelColor = 'red' | 'orange' | 'yellow' | 'green' | 'blue' | 'purple';

export type Priority = 'high' | 'medium' | 'low';

export type Label = {
  id: number;
  color: LabelColor;
};

/** タスクを登録、変更するときに送る形。 */
export type CardContent = {
  title: string;
  description: string | null;
  dueDate: string | null;
  priority: Priority | null;
  labelIds: number[];
};

export type Card = {
  id: number;
  listId: number;
  title: string;
  description: string | null;
  dueDate: string | null;
  priority: Priority | null;
  position: number;
  labels: Label[];
};
