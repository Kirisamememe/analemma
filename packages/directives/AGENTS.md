# directives(本文で使う directive の定義)

設計の判断と理由は同じフォルダの `DECISIONS.md`、全体の設計は `docs/design/editor.md` にある。

## 設計の原則

- CMS の形を知らない。API の出力の型を入力にせず、使う側から受け取る形はこの package が決める。
- 文言を持たない。誤りはコードと付随する値で返し、文言と訳は使う側が持つ。
- DOM や UI framework に依存しない(Bun・Node・ブラウザのどれでも動く)。
- 新しい directive を足すときはこの package の中で完結させ、解析器・HTML 変換・エディタの package を変えない。
- エディタに渡す描き方は、解析と同じ検査を通った directive だけを対象にする(公開サイトで文字のまま出るものをエディタで描かない)。
