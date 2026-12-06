export const CATEGORIES = [
  '食費',
  '交通費',
  '娯楽',
  '医療',
  '日用品',
  '通信',
  '住居',
  '光熱',
  '教育',
  'その他',
] as const;

export type Category = (typeof CATEGORIES)[number];
