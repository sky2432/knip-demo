# knip ハンズオン 🧹

> 「使われてないコード・依存・型」をプロジェクト横断で炙り出すツール **knip** を、
> 実際に手を動かしながら体験する LT 用デモです。

このデモには **わざと不要なコードを仕込んで** あります。
knip で検出 → 削除 → 設定で誤検知を抑制 → AI に自動実行させる、までを順番に体験します。

---

## 0. 準備

デモのアプリ依存（`dayjs` など）は **インストール済み** の状態から始めます。
ただし **knip はまだ入っていません**（STEP 1 で自分で入れます）。

> Node.js 18+ で動作。`pnpm` 推奨ですが `npm` / `yarn` でもOK。

このデモの構成：

```
src/
  index.ts          エントリーポイント（ここから import を辿る）
  format.ts         formatDate(使用中) + formatYen(未使用)
  greet.ts          greet(使用中)
  types.ts          User(使用中) + LegacyUser(未使用)
  generated.ts      自動生成ファイルの想定（未使用exportあり・触りたくない）
  legacy/
    oldHelper.ts    丸ごと未使用のファイル
scripts/
  seed.ts           独立スクリプト（= もう一つの起点）。seedSupport を使う
  seedSupport.ts    seed.ts だけが使うヘルパー（entry/ignore の違いの主役）
package.json        dayjs(使用) + lodash(未使用)
```

---

## STEP 1. knip をインストールして叩いてみる（zero-config）

knip を開発依存として追加します。

```bash
pnpm add -D knip        # npm i -D knip / yarn add -D knip でもOK
```

`package.json` に実行用のスクリプトも足しておくと便利：

```jsonc
{
  "scripts": {
    "start": "tsx src/index.ts",
    "knip": "knip"           // ← 追加
  }
}
```

あとは実行するだけ。**設定ファイルなしでいきなり動く**のが knip の良いところ。

```bash
pnpm knip        # スクリプトを足さず npx knip でもOK
```

こう出ます👇

```
Unused files (4)
scripts/seed.ts
scripts/seedSupport.ts
src/generated.ts
src/legacy/oldHelper.ts
Unused dependencies (1)
lodash         package.json
Unused devDependencies (1)
@types/lodash  package.json
Unused exports (1)
formatYen  function  src/format.ts:9:17
Unused exported types (1)
LegacyUser  type  src/types.ts:8:13
```

> 💡 **ポイント**：ESLint の `no-unused-vars` は「ファイル内」しか見ない。
> knip は **プロジェクト全体の依存グラフ** を辿るので、
> 「どこからも import されてないファイル / export / 依存パッケージ」まで分かる。

> 🚀 **実務での時短ワザ**：今回は中身を理解するため手動で入れましたが、公式の推奨は
> 一発コマンド `pnpm create @knip/config` です。これは
> **knip のインストール + `knip` スクリプト追加 + 初期 `knip.json` 生成** を
> まとめて自動でやってくれます（＝STEP1〜4の下準備が1コマンド）。
> やってることは同じなので、仕組みを理解した後はこちらが速い。

---

## STEP 2. 検出結果を「2種類」に仕分ける 🧠

knip の結果は、そのまま全部消すものではありません。**人間が仕分けます。**

| 種類 | 今回の該当 | 対応 |
|---|---|---|
| ✅ 本当に不要 → **消す** | `oldHelper.ts` / `lodash` / `@types/lodash` / `formatYen` / `LegacyUser` | コード・依存を削除 |
| ⚠️ 誤検知 → **設定で教える** | `scripts/seed.ts` + `scripts/seedSupport.ts`（手動で叩く起点とその部品）/ `generated.ts`（自動生成で触らない） | `knip.json` に書く |

---

## STEP 3. 本当に不要なものを消す ✂️

```bash
# 未使用ファイルを削除
rm src/legacy/oldHelper.ts

# 未使用の依存を削除
pnpm remove lodash @types/lodash
```

`src/format.ts` から `formatYen` を、`src/types.ts` から `LegacyUser` を手で削除。

もう一度実行：

```bash
pnpm knip
```

→ 残るのは誤検知 3件（`scripts/seed.ts` / `scripts/seedSupport.ts` / `src/generated.ts`）だけになるはず。

---

## STEP 4. knip.json で誤検知を黙らせる ⚙️

プロジェクト直下に `knip.json` を作成：

```json
{
  "$schema": "https://unpkg.com/knip@6/schema.json",
  "entry": ["scripts/seed.ts"],
  "ignore": ["src/generated.ts"]
}
```

覚えるキーは基本この3つだけ：

| キー | 意味 | 今回の使い道 |
|---|---|---|
| `entry` | 解析の **起点**（ここから import を辿る）。**デフォルトに追加** される | `scripts/seed.ts` も起点だと教える |
| `ignore` | 解析から **除外** するファイル | 自動生成の `generated.ts` を無視 |
| `ignoreDependencies` | 「未使用」と出るが **消したくない依存** を許可 | （今回は無し。例は下記） |

> 💡 `src/index.ts` は **書かなくてOK**。knip がデフォルトで起点扱いするので、
> 明示すると「冗長」とヒントが出ます。`entry` は "デフォルト + 自分の追加分"。

### 🔬 entry と ignore はどう違う？ — 実験して体感する

「`scripts/seed.ts` の誤検知を消したい」とき、`entry` と `ignore` の**どちらでも seed.ts は消えます**。
でも結果は違います。ポイントは **seed.ts だけが使っている `scripts/seedSupport.ts`**。
3パターンを実際に叩いて、`Unused files` の数を見比べてください。

**① ignore に入れた場合** — seed.ts は消えるが…
```jsonc
{ "ignore": ["scripts/seed.ts"] }
```
```
Unused files (2)
scripts/seedSupport.ts   ← ⚠️ 道連れで未使用扱いに！
src/generated.ts
```
👉 `ignore` は「**そのファイルを見なかったことにする**」。seed.ts を見ないので、
seed.ts が使っていた `seedSupport.ts` が **孤立して未使用** と誤検知される。

**② entry に入れた場合** — seed.ts も seedSupport.ts も消える
```jsonc
{ "entry": ["scripts/**"] }
```
```
Unused files (1)
src/generated.ts
```
👉 `entry` は「**ここを起点に import を辿る**」。seed.ts を起点にするので、
そこから使われている `seedSupport.ts` まで **芋づる式に「使用中」** と判定される。

#### まとめ（スライド1枚用）

| | entry | ignore |
|---|---|---|
| 意味 | 起点を**追加** | 解析から**除外** |
| 中の import は | **辿る**（依存も生き残る） | **辿らない**（依存が孤立しうる） |
| 使いどき | そこから他を使う**起点**（スクリプト等） | 中身を見る必要のない**自動生成・除外物** |

> 🔌 **たとえ**：entry =「ここも電源（ブレーカー）だよ」と教える → 繋がる配線が全部生きる。
> ignore =「この部屋は調査対象外」の札を貼る → 中で何があっても報告しないだけ。

実行して、何も出なければ（exit 0）クリーン達成 🎉

```bash
pnpm knip
echo "exit=$?"   # → exit=0
```

<details>
<summary>📌 ignoreDependencies の実例（実プロジェクト yachiyo-room より）</summary>

```jsonc
{
  "ignoreDependencies": ["supabase"]  // CLIでしか使わず import しないので未使用に見える
}
```
CLI ツールや、設定ファイル経由で暗黙に使われる依存は import が無いため
「未使用」と誤検知される。これを許可するのが `ignoreDependencies`。
</details>

---

## STEP 5. ⭐ AI に自動実行させる（Claude Code hooks）

ここが本題のおすすめ。**AI にコードを書かせると、使わなくなった関数や依存が消されず残りがち。**
そこで「**AI が作業を終えた瞬間に knip を自動実行**」して、不要コードが出たら本人に直させます。

`.claude/settings.json` に **Stop フック**（= 応答終了時に発火）を追加：

```json
{
  "hooks": {
    "Stop": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "out=$(npx knip 2>&1); rc=$?; if [ $rc -ne 0 ]; then echo \"$out\" >&2; exit 2; fi"
          }
        ]
      }
    ]
  }
}
```

**仕掛けのキモ**：
- knip が不要コードを見つけると **exit 1** で終わる
- それを受けてフックが **`exit 2`** ＋ 結果を **標準エラー** に出力
- Claude Code は `exit 2` の stderr を **「直せ」というフィードバックとして読み取り、自分で後始末する**
- → 人間が指摘しなくても「書く → 自己点検 → 直す」ループが回る

> 💬 これが **ハーネスエンジニアリング**：AI 単体の賢さに頼るのではなく、
> 周りに自動チェックの "治具" を組んで、品質を **仕組み** で担保する考え方。
> lint / format / 型チェック / 未使用検出 を全部フックに寄せると、AI の出力が安定する。

（このリポジトリでは `solution/settings.json` に同じものを置いてあります）

---

## まとめ

1. `pnpm knip` … 設定ゼロで即実行できる
2. 結果は **「消す」と「設定で教える」に仕分ける**
3. `knip.json` は `entry` / `ignore` / `ignoreDependencies` を最小限から育てる
4. **CI だけでなく AI の開発ループに組み込む**のが今っぽい使い方

> 📂 完成形の設定は `solution/` に入っています（答え合わせ用）。
> 🔁 デモをリセットしたい時は `git checkout .` または再 clone。

---

### 参考
- knip 公式: https://knip.dev/overview/getting-started
