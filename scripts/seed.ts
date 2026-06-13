// `tsx scripts/seed.ts` で直接叩く独立スクリプト（= もう一つのエントリーポイント）。
// src/index.ts からは辿れないので、zero-config だと "未使用ファイル" と誤検知される。
// → knip.json の "entry" に "scripts/**" を足して「これも起点だよ」と教える。
import { greet } from "../src/greet.js";

import { buildSeedRows } from "./seedSupport.js";

for (const row of buildSeedRows()) {
  console.log(greet(row));
}
