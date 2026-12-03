# markdown-theme(本文の見た目の変数)

理由は同じフォルダの `DECISIONS.md` にある。全体の設計は `docs/design/editor.md`。

## 守ること

- このリポジトリのほかのワークスペースを import せず、`package.json` にも書かない。
- 変数の名前と既定の値は、`src/variables.ts` の1か所に書く。エディタと HTML の見た目は、ここから読み、値を写さない。
- `theme.css` は手で書かない。`src/variables.ts` を変えたら、`bun --cwd=packages/markdown-theme run generate` で作り直す(テストが、作り直していない `theme.css` を止める)。
- 規則(どの要素にどの値を当てるか)を持たない。規則は、エディタと HTML の見た目の側が、自分の DOM に合わせて持つ。
- `src/` は、Bun・Node・DOM の API を使わない。
- テストだけが使う部品(`findFractionalLengths`)は、`src/testing/` に置き、`@analemma/markdown-theme/testing` から出す。製品のコードと、package の入口(`src/index.ts`)からは import しない。
