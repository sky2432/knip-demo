import dayjs from "dayjs";

import { formatDate } from "./format.js";
import { greet } from "./greet.js";
import type { User } from "./types.js";

const user: User = { name: "テストユーザー", joinedAt: dayjs("2026-06-13").toDate() };

console.log(greet(user.name));
console.log(`登録日: ${formatDate(user.joinedAt)}`);
