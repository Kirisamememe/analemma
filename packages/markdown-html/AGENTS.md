# markdown-html(本文の HTML への変換)

設計の判断と理由は同じフォルダの `DECISIONS.md`、全体の設計は `docs/design/editor.md` にある。

## 設計の原則

- 文法と解析を持たず、`@analemma/markdown-parser` の構文木(mdast)を HTML へ変換する。文法の判断をやり直さない。
- directive の定義を持たず、使う側から渡された定義で描く。新しい directive のためにこの package を変えない。
- 本文に書いた Markdown・HTML は許可リストを通してから出し、directive の定義が返した要素は通さない。
- 文言と見た目の値を持たない。誤りはコード・位置・付随値で返し、見た目は `@analemma/markdown-theme` の変数で受ける。
- DOM や UI framework に依存しない(Bun・Node・ブラウザのどれでも動く)。
