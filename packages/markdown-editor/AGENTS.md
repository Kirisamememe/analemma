# markdown-editor(本文の編集)

設計の判断と理由は同じフォルダの `DECISIONS.md`、全体の設計は `docs/design/editor.md` にある。

## 設計の原則

- UI framework に依存せず DOM に直接描く。React の部品にするのは使う側(管理画面)の薄い包みだけ。
- 文言・見た目の値・画面(toolbar・画像選択・誤り一覧など)を持たない。ラベルは使う側から受け取り、見た目の値は `@analemma/markdown-theme` の変数で受ける。
- 編集中は共通の文法の構文木から表示を組み、原稿全体の mdast や HTML 変換を main thread の入力処理から呼ばない。
- DOM が要らない処理(解析・行の対応・高さ計算)は DOM を使うコードと分けて書く。
- 記法を変更するときは、同じ本文について WYSIWYG エディタの表示と公開用の構文木が一致することをテストする。
