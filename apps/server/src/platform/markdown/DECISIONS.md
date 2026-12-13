# 決めたことと理由(platform の markdown)

- `src/platform/markdown/` は、`@analemma/markdown-parser` と `@analemma/directives` の読み込みと directive の登録を feature のコードから隔離する薄い境界にする。
- `parseMarkdown` は `MarkdownDocument["tree"]` の型を消去せずに返し、ノードの種別の判別共用体(`MarkdownNode`)を保つ。どのノードを捨ててどうつなぐかといった業務の規則は platform に置かず、使う側の feature で網羅的な `switch` により扱う。

## 割り切ったこと

今はない。
