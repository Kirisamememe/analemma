# 決めたことと理由(markdown-theme)

## package の形

- 場所は `packages/markdown-theme`、パッケージ名は `@analemma/markdown-theme`。本文の見た目の変数の名前と、既定の値を持つ。エディタ(`@analemma/markdown-editor`)と、HTML の見た目の両方が読む。どちらかに置くと、もう片方が、見た目のために、エディタか HTML への変換に依存することになる。
- このリポジトリのほかのワークスペースに依存しない。いつでも単独のライブラリとして配れる形に保つため。
- 変数の名前は `--markdown-` で始める(ユーザーが決めた)。本文に付ける class の `.markdown` と同じ語で、読めば何の変数かが分かる。`--md-` は、Material の部品の変数(`--md-sys-color-*` など)と重なる。

## 値の書き方

- 名前と既定の値は、JS(`src/variables.ts`)に1回だけ書く。エディタと HTML の見た目(`@analemma/markdown-html` の `style.css`)は、JS から読む。既定の値を置く CSS(`theme.css`)も、JS から作る。同じ値を2か所に書くと、片方だけを直して食い違う。
- `theme.css` は、生成した物をコミットして配る。使う側の bundler が、CSS のファイルとして読めるようにするため。作り直し忘れは、テストが、`theme.css` と JS から作った CSS を比べて止める。生成物なので、整形の対象から外す(`.oxfmtrc.json`)。整形すると、JS から作った CSS と食い違う。
- `package.json` の `sideEffects` には、CSS のファイルを書く。`false` にすると、JS から `theme.css` を import したとき、bundler が、使われていないものとして落としうる。
- 既定の値は、`theme.css` で、Tailwind の `theme` の layer の `:root` に置く。使う側が、layer の外か、後の layer で置いた値が勝つ。
- 既定の値を持たない変数(リンクの色など、置かなければ基本の色になるもの)は、`:root` に置かない。`:root` で `--markdown-link: var(--markdown-accent)` と置くと、値は `:root` で決まり、本文の要素で `--markdown-accent` を置き直しても、リンクの色が変わらない。代わりの変数は、値を読む所で、`var()` の代わりの値として書く(`cssValue`)。
- エディタと HTML の見た目は、`theme.css` が読み込まれていなくても、同じ見た目になる。値を読む所に、既定の値を代わりの値として書く(`cssValue`)。`theme.css` は、使う側が、自分の CSS で変数を読むときのためにある。
- 大きさは、どれも、1rem が 16px のときに整数の px になる rem で書く。小数の px は、行の位置をずらす。余白は、余白の単位の整数倍を `spaces` で作る。
- 縦の長さが整数の px になるかを確かめる関数(`findFractionalLengths`)は、`@analemma/markdown-theme/testing` から出す。エディタと HTML の見た目のテストが、同じ決まりで確かめる。値の決まりと、確かめ方を、同じ package で直せる。テストのほかからは import できない(`tooling/structure/imports/test-only-imports.ts`)。
- 色の変数は、基本の6つ(背景・文字・控えめな文字・accent・背景の薄い色・線)と、部分ごとの変数の2段にする。部分ごとの変数は、置かなければ基本の色になる。配色を替えるだけなら6つで済み、表の罫線のような一部だけの色も替えられる。
- 色の既定の値は、`light-dark()` で、明るい配色と暗い配色の両方を持つ。使う側が `color-scheme` を置けば、配色が替わる。
- 見出しと、表と画像のキャプションの中の、行内のコードの文字の大きさは、変数にせず、周りの文字の大きさの変数から計算する(見出しでは 2px、表とキャプションでは 1px 小さくする。`inlineCodeFontSizes`)。数で決めると、使う側が見出しを小さくしたとき、コードだけが大きく残る。
- 表の行の高さと上下の余白、画像の上の余白は、変数にせず、数(1rem が 16px のときの px)で出す。エディタが、描く前の高さの見積もりに使う値で、変数で置き直せると、見積もりと、描いた高さが食い違う。

## 割り切ったこと

無し。
