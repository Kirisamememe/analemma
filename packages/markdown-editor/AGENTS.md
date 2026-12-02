# markdown-editor(本文の編集)

理由は同じフォルダの `DECISIONS.md` にある。全体の設計は `docs/design/editor.md`。

## 守ること

- 依存してよいワークスペースは、`@analemma/markdown-parser` だけ。管理画面・server・contract・client・ui を import せず、`package.json` にも書かない。
- UI の framework に依存しない。DOM に直接描く。React の部品にするのは、使う側(管理画面)の薄い包みだけ。
- 文言を持たない。画面に出すラベルは、使う側から受け取る。
- 見た目の値を持ち込まない。色・文字・間隔は、この package の変数で受ける。管理画面のデザインシステムの変数や class を、直接使わない。
- 画面を持たない。toolbar、画像を選ぶ画面、誤りの一覧は、使う側が作る。
- 編集中の main thread で、`@analemma/markdown-parser` の解析と変換を呼ばない(5万字で 60〜130 ms かかる)。打つたびに動く処理は、CodeMirror の解析器の構文木から作る。
- DOM が要らない処理(解析、行の対応、高さの計算)は、DOM を使うコードと分けて書く。テストは、テストするコードと同じフォルダの `__tests__` に置く。
- 複数のテストのファイルで使う部品は、`src/testing/` に置く。テストだけが import できる(`tooling/structure/test-only-imports.ts`)。製品のコードと、package の入口からは、import しない。
- 記法の読み方を足すとき・直すときは、公開サイトと同じ解析器の、その記法の文法の決まりを1つずつ見本にして、見比べのテストに足す。思いついた見本だけで済ませない。
