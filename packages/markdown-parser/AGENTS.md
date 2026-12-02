# markdown-parser(本文の文法と解析)

理由は同じフォルダの `DECISIONS.md` にある。全体の設計は `docs/design/editor.md`。

## 守ること

- このリポジトリのほかのワークスペース(管理画面・server・contract・client・ui)を import せず、`package.json` にも書かない。
- directive の定義を持たない。本文で使える directive は、使う側が、定義として渡す。新しい directive を足すために、この package を変えない。
- CMS の形を知らない。API の出力の型を、この package の入力にしない。使う側から受け取るものの形は、この package が決める。
- 文言を持たない。誤りは、文ではなく、どの誤りかを表すコードと、位置と、付随する値で返す。画面に出す文言と訳は、使う側が持つ。
- DOM にも、UI の framework にも依存しない。`src/` は、Bun・Node・ブラウザのどれでも動くコードにする。
- テストは、テストするコードと同じフォルダの `__tests__` に置き、この package だけで通るようにする(`bun --cwd=packages/markdown-parser run test`)。
- 記法の読み方を足すとき・直すときは、公開サイトと同じ解析器の、その記法の文法の決まりを1つずつ見本にして、見比べのテストに足す。思いついた見本だけで済ませない。
