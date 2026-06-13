// ← index.ts で使われている（正常）
export type User = {
  name: string;
  joinedAt: Date;
};

// ← どこからも使われていない未使用の型（knip が検出する）
export type LegacyUser = {
  id: number;
  nickname: string;
};
