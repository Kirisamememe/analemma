# 決めたことと理由(markdown-editor)

## package の形

- 場所は `packages/markdown-editor`、パッケージ名は `@analemma/markdown-editor`(ユーザーが決めた)。
- 依存してよいワークスペースは、本文の文法と解析の package(`@analemma/markdown`)だけにする。いつでも単独のライブラリとして配れる形に保つため(`docs/design/editor.md` の「ライブラリとして配れる形に保つ」)。`tooling/structure/` のテストが確かめる。
- 配る形(build するか、npm にどう固めるか)は、まだ決めていない。npm で公開する手順と一緒に決める(直下の `AGENTS.md` の「まだ決めていないこと」)。

## 割り切ったこと

まだ無い。
