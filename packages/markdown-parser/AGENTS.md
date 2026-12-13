# markdown-parser(本文の文法と解析)

設計の判断と理由は同じフォルダの `DECISIONS.md`、全体の設計は `docs/design/editor.md` にある。

## 設計の原則

- 編集と公開に同じ文法を渡し、mdast 変換時に文法の判断をやり直さない。
- directive の定義・CMS の形・文言を持たない。誤りはコード・位置・付随値で返し、文言と訳は使う側が持つ。
- DOM や UI framework に依存しない(Bun・Node・ブラウザのどれでも動く)。
