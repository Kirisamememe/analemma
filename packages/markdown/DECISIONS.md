# 決めたことと理由(markdown)

## package の形

- 場所は `packages/markdown`、パッケージ名は `@analemma/markdown`。本文の形式の名前(Markdown)を、そのまま package の名前にする。
- このリポジトリのほかのワークスペースに依存しない(ユーザーが決めた)。いつでも単独のライブラリとして配れる形に保つため。`package.json` の `dependencies`・`devDependencies`・`peerDependencies` に、`@analemma/` で始まる名前が無いことを、`tooling/structure/` のテストが確かめる。
- 配る形(build するか、npm にどう固めるか)は、まだ決めていない。npm で公開する手順と一緒に決める(直下の `AGENTS.md` の「まだ決めていないこと」)。それまでは、リポジトリの中のワークスペースが、ソースのまま読む。

## 実行環境

- server でもブラウザでも動かすので、`src/` は、Bun・Node・DOM の API を使わない。
- 止める仕組みは2つある。
  - lint。`packages/*/src/**` に、Bun と Node のモジュールとグローバルの制限が掛かる(`tooling/lint/config/workspace-overrides.ts`)。
  - 環境の型を持たない `tsconfig.src.json` での型検査。`src/` に最初のファイルが入ったら、`typecheck` の script で流す。
- テストは `bun:test` を使うので、`tsconfig.json` にだけ Bun の型を足す。

## 割り切ったこと

まだ無い。
