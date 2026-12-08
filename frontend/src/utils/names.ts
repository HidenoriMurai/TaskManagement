import type { LabelColor, Priority } from '../api/types';

// 画面に表示する、ラベルと優先度の日本語名

export const LABEL_NAMES: Record<LabelColor, string> = {
  red: '赤',
  orange: '橙',
  yellow: '黄',
  green: '緑',
  blue: '青',
  purple: '紫',
};

export const PRIORITY_NAMES: Record<Priority, string> = {
  high: '高',
  medium: '中',
  low: '低',
};
