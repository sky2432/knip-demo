import dayjs from "dayjs";

// ← index.ts から使われている（正常）
export function formatDate(date: Date): string {
  return dayjs(date).format("YYYY/MM/DD");
}

// ← どこからも import されていない未使用 export（knip が検出する）
export function formatYen(amount: number): string {
  return `¥${amount.toLocaleString("ja-JP")}`;
}
