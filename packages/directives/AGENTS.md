# directives(本文で使う directive の定義)

理由は同じフォルダの `DECISIONS.md` にある。全体の設計は `docs/design/editor.md`。

## 守ること

- 製品のコード(`src/` の、テストのほか)が import してよいワークスペースは、`@analemma/markdown-parser` と `@analemma/markdown-html` だけ。`@analemma/markdown-editor` は、テストだけが import する。管理画面・server・contract・client・ui は、import せず、`package.json` にも書かない。
- CMS の形を知らない。API の出力の型を、この package の入力にしない。画像の一覧のように、使う側から受け取るものの形は、この package が決める。
- 文言を持たない。誤りは、コードと、付随する値で返す。画面に出す文言と訳は、使う側が持つ。
- 入口の `@analemma/directives` から届くコードは、DOM にも、UI の framework にも依存しない。Bun・Node・ブラウザのどれでも動くコードにする。
- directive を足すときは、`src/` に、その directive のフォルダを作り、解析と変換に渡す定義は `src/index.ts` から、エディタに渡す描き方は `src/editor.ts` から出す。解析器・HTML への変換・エディタの package は、変えない。
- エディタに渡す描き方は、解析と同じ検査を通った directive だけを描く。公開サイトで文字のまま出るものを、エディタで描かない。
- テストは、テストするコードと同じフォルダの `__tests__` に置く(`bun --cwd=packages/directives run test`)。
