# markdown-parser(本文の文法と解析)

理由は同じフォルダの `DECISIONS.md` にある。全体の設計は `docs/design/editor.md`。

## 守ること

- このリポジトリのほかのワークスペース(管理画面・server・contract・client・ui)を import せず、`package.json` にも書かない。
- 文法は `/syntax` に置き、編集と公開に同じものを渡す。mdast に変換するときも文法の判断をやり直さない。
- 文法(`src/syntax/`)は下の層。テストの外のファイルは、`src/syntax/` の外を import しない(`tooling/structure/` のテストが止める)。
- directive の定義を持たない。本文で使える directive は、使う側が、定義として渡す。新しい directive を足すために、この package を変えない。
- CMS の形を知らない。API の出力の型を、この package の入力にしない。使う側から受け取るものの形は、この package が決める。
- 文言を持たない。誤りは、文ではなく、どの誤りかを表すコードと、位置と、付随する値で返す。画面に出す文言と訳は、使う側が持つ。
- DOM にも、UI の framework にも依存しない。`src/` は、Bun・Node・ブラウザのどれでも動くコードにする。
- テストは、テストするコードと同じフォルダの `__tests__` に置き、この package だけで通るようにする(`bun --cwd=packages/markdown-parser run test`)。
