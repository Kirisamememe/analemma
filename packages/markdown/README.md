# @analemma/markdown

記事の本文の、文法と解析の package。

- 本文は、Markdown に少数の拡張(directive)を足した形式で書く。形式と全体の設計は [docs/design/editor.md](../../docs/design/editor.md) にある。
- 特定の実行環境(Bun・Node・ブラウザ)にも、UI の framework にも依存しない。
- このリポジトリのほかのワークスペースを import しない。
