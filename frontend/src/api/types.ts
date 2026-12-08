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

export type Card = {
  id: number;
  listId: number;
  title: string;
  description: string | null;
  dueDate: string | null;
  priority: Priority | null;
  position: number;
  labels: { id: number; color: LabelColor }[];
};
