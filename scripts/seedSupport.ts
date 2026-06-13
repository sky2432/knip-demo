// seed.ts だけが使うヘルパー（他からは一切使われていない）。
// この「seed.ts 経由でしか生きていない」関係が、entry と ignore の違いを浮かび上がらせる。
export function buildSeedRows(): string[] {
  return ["room-1", "room-2", "room-3"];
}
