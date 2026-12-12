# 決めたことと理由(platform の markdown)

- `src/platform/markdown/` は、`@analemma/markdown-parser` と `@analemma/directives` を feature のコードから隔離する境界にする。
- mdast の構文木をそのまま feature へ返さず、用途ごとの関数(`extractImageIds`・`extractPlainText`)だけを出す。構文木を渡すと、feature の側が mdast のノード名に依存してパーサーの変更に引きずられるため。
- `extractPlainText` は、`MarkdownDocument["tree"]` の型を保ったまま網羅的な `switch` でノードをたどる。新しいノードがパーサーに足されたときに、型検査で扱い漏れを見つけられるようにする。

## 割り切ったこと

今はない。
