# @analemma/markdown-parser

記事の本文の、文法と解析の package。

- 本文は、Markdown に少数の拡張(directive)を足した形式で書く。形式と全体の設計は [docs/design/editor.md](../../docs/design/editor.md) にある。
- 構文木(mdast)を HTML にするのは、`@analemma/markdown-html`。
- 特定の実行環境(Bun・Node・ブラウザ)にも、UI の framework にも依存しない。
- このリポジトリのほかのワークスペースを import しない。
- directive の書き方を、1つも持たない。本文で使える directive は、使う側が、書き方として渡す。画像の directive(`::image`)の定義は、`@analemma/directives` にある。

## 使い方

本文の文法は `@analemma/markdown-parser/syntax` の `markdownSyntax` からも使える。この入口に直接渡す文字列の改行は LF とする。CodeMirror は LF にそろえて変更した範囲を読み直す。`createMarkdownParser` は CR・CRLF の原稿も受け付ける。

### 解析する

`createMarkdownParser` に、本文で使える directive の書き方を渡し、`parse` に本文の文字列を渡す。`note` は、下の「directive を足す」で作る書き方。

```ts
import { createMarkdownParser } from "@analemma/markdown-parser";

const parser = createMarkdownParser({ directives: [note] });
const document = parser.parse("# 夏の記録\n\n::note[台風に注意]{tone=warning}");
```

| 返すもの          | 中身                             |
| ----------------- | -------------------------------- |
| `document.source` | 渡した本文の文字列               |
| `document.tree`   | 構文木(mdast)。JSON にできる     |
| `document.issues` | 解析で見つけた誤り(下の「誤り」) |

- `recheck` に、別の設定で解析した本文を渡すと、この解析器の書き方でもう一度確かめる。書き方に無い directive と、属性を誤った directive は、書いた文字に戻り、誤りに加わる。

### 本文に書かれた directive を取り出す

```ts
import { createMarkdownParser, directiveUses } from "@analemma/markdown-parser";

const parser = createMarkdownParser({ directives: [{ name: "note" }] });
const uses = directiveUses(parser.parse(source));
```

- 解析した本文を渡す。本文に出てくる順に、directive の名前と属性を返す。
- 返すのは、書き方を渡してあり、属性を誤っていない、leaf の directive(`::名前`)だけ。

### 誤り

誤りは、どの誤りかを表すコード(`code`)と、本文の文字列の中の位置(`start`・`end`)と、付随する値(`values`)で返す。画面に出す文言は、使う側が持つ。

| コード                        | 何の誤りか                                 | `values`            |
| ----------------------------- | ------------------------------------------ | ------------------- |
| `unknown-directive`           | 対応する書き方が無い、ブロックの directive | `name`              |
| `missing-directive-attribute` | directive に、要る属性が無いか、値が空     | `name`・`attribute` |
| `unknown-directive-attribute` | directive に、使えない属性がある           | `name`・`attribute` |

- 対応する書き方が無い leaf の directive(`::名前`)と、属性を誤った directive は、書いた文字のまま出る。
- container の directive(`:::名前`)は、最初の行と閉じる行だけが、書いた文字のまま出る。中身は、普通の本文として読まれる。
- コードは、定数でも export している(`UNKNOWN_DIRECTIVE` など)。コードの型は `MarkdownIssueCode`。使う側が足した directive は、自分のコードを返せるので、誤りの `code` の型は、文字列にしてある。

### directive を足す

leaf の directive(`::名前[中身]{属性}`)の書き方を渡せる。

- `check` は、属性を検査して、誤りを返す。誤りのある directive は、書いた文字のまま出る。
- 同じ名前の directive を2つ渡すと、throw する。
- 描き方(`resolve`)を足した定義は、`@analemma/markdown-html` に渡す。

```ts
import type { DirectiveSyntax } from "@analemma/markdown-parser";

const note: DirectiveSyntax = {
  name: "note",
  check: ({ attributes }) =>
    attributes["tone"] === undefined
      ? [{ code: "missing-note-tone", values: { attribute: "tone" } }]
      : [],
};
```
