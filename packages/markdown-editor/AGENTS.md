# markdown-editor(本文の編集)

理由は同じフォルダの `DECISIONS.md` にある。全体の設計は `docs/design/editor.md`。

## 守ること

- 依存してよいワークスペースは、`@analemma/markdown-parser` と `@analemma/markdown-theme` だけ。管理画面・server・contract・client・ui を import せず、`package.json` にも書かない。
- UI の framework に依存しない。DOM に直接描く。React の部品にするのは、使う側(管理画面)の薄い包みだけ。
- 文言を持たない。画面に出すラベルは、使う側から受け取る。
- 見た目の値を持ち込まない。色・文字・間隔は、`@analemma/markdown-theme` の変数で受ける。値を写さない。管理画面のデザインシステムの変数や class を、直接使わない。
- 画面を持たない。toolbar、画像を選ぶ画面、誤りの一覧は、使う側が作る。
- 編集中は共通の文法の構文木から表示を組む。原稿全体の mdast や HTML への変換は main thread の入力処理から呼ばない。
- DOM が要らない処理(解析、行の対応、高さの計算)は、DOM を使うコードと分けて書く。テストは、テストするコードと同じフォルダの `__tests__` に置く。
- 複数のテストのファイルで使う部品は、`src/testing/` に置く。テストだけが import できる(`tooling/structure/imports/test-only-imports.ts`)。製品のコードと、package の入口からは、import しない。
- 記法を変更するときは、同じ本文について WYSIWYG エディタの表示と公開用の構文木が一致することをテストする。
