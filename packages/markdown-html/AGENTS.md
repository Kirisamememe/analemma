# markdown-html(本文の HTML への変換)

理由は同じフォルダの `DECISIONS.md` にある。全体の設計は `docs/design/editor.md`。

## 守ること

- 依存してよいワークスペースは、`@analemma/markdown-parser` と `@analemma/markdown-theme` だけ。管理画面・server・contract・client・ui・エディタを import せず、`package.json` にも書かない。
- 文法と解析を持たない。本文は `@analemma/markdown-parser` で解析し、その構文木(mdast)を HTML にする。文法の判断をやり直さない。
- directive の定義を持たない。本文で使える directive は、使う側が、描き方を含む定義として渡す。新しい directive を足すために、この package を変えない。
- 本文に書いたもの(Markdown と HTML)は、許可の一覧を通してから出す。directive の定義が返した要素は、一覧を通さない。
- 文言を持たない。誤りは、文ではなく、どの誤りかを表すコードと、位置と、付随する値で返す。脚注の見出しのような読み上げ用の名前は、使う側から受け取る。
- 見た目の値を持ち込まない。色・文字・間隔は、`@analemma/markdown-theme` の変数で受ける。値を写さない。
- `style.css` は手で書かない。`src/style/markdown-styles.ts` を変えたら、`bun --cwd=packages/markdown-html run generate` で作り直す(テストが、作り直していない `style.css` を止める)。
- DOM にも、UI の framework にも依存しない。`src/` は、Bun・Node・ブラウザのどれでも動くコードにする。
- テストは、テストするコードと同じフォルダの `__tests__` に置き、この package だけで通るようにする(`bun --cwd=packages/markdown-html run test`)。
