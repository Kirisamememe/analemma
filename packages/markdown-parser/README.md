# @analemma/markdown-parser

記事の本文の、文法と解析の package。

- 本文は、Markdown に少数の拡張(directive)を足した形式で書く。形式と全体の設計は [docs/design/editor.md](../../docs/design/editor.md) にある。
- 特定の実行環境(Bun・Node・ブラウザ)にも、UI の framework にも依存しない。
- このリポジトリのほかのワークスペースを import しない。
- directive の定義を、1つも持たない。本文で使える directive は、使う側が、定義として渡す。画像の directive(`::image`)の定義は、`@analemma/directives` にある。

## 使い方

本文の文法は `@analemma/markdown-parser/syntax` の `markdownSyntax` からも使える。この入口に直接渡す文字列の改行は LF とする。CodeMirror は LF にそろえて変更した範囲を読み直す。`createMarkdownParser` と `createMarkdown` は CR・CRLF の原稿も受け付ける。

### 解析する

`createMarkdown` に、本文で使える directive の定義を渡し、`parse` に本文の文字列を渡す。`note` は、下の「directive を足す」で作る定義。

```ts
import { createMarkdown } from "@analemma/markdown-parser";

const markdown = createMarkdown({ directives: [note] });
const document = markdown.parse(
  "# 夏の記録\n\n::note[台風に注意]{tone=warning}",
);
```

| 返すもの          | 中身                             |
| ----------------- | -------------------------------- |
| `document.source` | 渡した本文の文字列               |
| `document.tree`   | 構文木(mdast)。JSON にできる     |
| `document.issues` | 解析で見つけた誤り(下の「誤り」) |

解析だけをするなら、`createMarkdownParser` を使う。directive の描き方を渡さなくてよい。

```ts
import { createMarkdownParser } from "@analemma/markdown-parser";

const parser = createMarkdownParser({ directives: [{ name: "note" }] });
const { issues, tree } = parser.parse(source);
```

### HTML にする

`render` が、HTML の構文木(hast)と、誤りの一覧を返す。`toHtml` で、HTML の文字列にする。

```ts
import { createMarkdown, toHtml } from "@analemma/markdown-parser";

const markdown = createMarkdown({
  directives: [note],
  footnotes: {
    heading: "脚注",
    back: (footnote, reference) =>
      `脚注 ${footnote} の参照 ${reference} へ戻る`,
  },
});

const { issues, tree } = markdown.render(markdown.parse(source));
const html = toHtml(tree);
```

- `render` には、同じ `createMarkdown` の `parse` が返したものを渡す。
- `issues` は、解析で見つけた誤りと、変換で見つけた誤りを、本文の順に並べたもの。
- 本文に書いた HTML は、許可した要素と属性だけが残る。`toHtml` が返す文字列は、そのまま差し込める。
- directive の定義が返した要素は、許可の一覧を通らない。定義の中では、本文から来た値(属性)を、そのまま URL や script に入れない。
- `footnotes` を渡さないと、脚注の見出しと、本文へ戻るリンクの名前は、英語になる。
- 脚注の見出しには、class の `sr-only` が付く。画面から隠す CSS は、使う側が持つ。

### 本文に書かれた directive を取り出す

```ts
import { createMarkdownParser, directiveUses } from "@analemma/markdown-parser";

const parser = createMarkdownParser({ directives: [{ name: "note" }] });
const uses = directiveUses(parser.parse(source));
```

- 解析した本文を渡す。本文に出てくる順に、directive の名前と属性を返す。
- 返すのは、定義があり、書き方を誤っていない、leaf の directive(`::名前`)だけ。

### 誤り

誤りは、どの誤りかを表すコード(`code`)と、本文の文字列の中の位置(`start`・`end`)と、付随する値(`values`)で返す。画面に出す文言は、使う側が持つ。

| コード                        | 何の誤りか                                               | `values`               |
| ----------------------------- | -------------------------------------------------------- | ---------------------- |
| `unknown-directive`           | 対応する定義が無い、ブロックの directive                 | `name`                 |
| `missing-directive-attribute` | directive に、要る属性が無いか、値が空                   | `name`・`attribute`    |
| `unknown-directive-attribute` | directive に、使えない属性がある                         | `name`・`attribute`    |
| `disallowed-html-element`     | 許可していない HTML の要素。描くときに消える             | `element`              |
| `disallowed-html-attribute`   | 許可していない HTML の属性か、属性の値。描くときに消える | `element`・`attribute` |

- 対応する定義が無い leaf の directive(`::名前`)と、属性を誤った directive は、書いた文字のまま出る。
- container の directive(`:::名前`)は、最初の行と閉じる行だけが、書いた文字のまま出る。中身は、普通の本文として読まれる。
- 許可していない HTML の誤りの位置は、開始タグの範囲。Markdown の記法(リンクなど)から作った要素の誤りは、その記法の範囲。
- directive の定義が返した、描けない理由(`fault`)と、許可していない HTML は、HTML になる所についてだけ返す。どこからも引かれていない脚注の中のものは、返らない。
- コードは、定数でも export している(`UNKNOWN_DIRECTIVE` など)。コードの型は `MarkdownIssueCode`。使う側が足した directive は、自分のコードを返せるので、誤りの `code` の型は、文字列にしてある。

### directive を足す

leaf の directive(`::名前[中身]{属性}`)を、定義として渡せる。

- `check` は、属性を検査して、誤りを返す。誤りのある directive は、書いた文字のまま出る。
- `resolve` は、指す先を引いて、描く関数(`render`)か、描けない理由(`fault`)を返す。`fault` を返すと、その directive は何も出さず、誤りの一覧に出る。
- `render` が受け取る `children` は、`[ ]` の中を HTML の構文木にしたもので、許可した要素だけが残っている。
- 同じ名前の directive を2つ渡すと、throw する。

```ts
import {
  type DirectiveDefinition,
  createMarkdown,
} from "@analemma/markdown-parser";

const TONES = new Set(["info", "warning"]);

const note: DirectiveDefinition = {
  name: "note",
  check: ({ attributes }) =>
    attributes["tone"] === undefined
      ? [{ code: "missing-note-tone", values: { attribute: "tone" } }]
      : [],
  resolve: ({ attributes }) =>
    TONES.has(attributes["tone"] ?? "")
      ? {
          render: (children) => [
            {
              type: "element",
              tagName: "aside",
              properties: {},
              children: [...children],
            },
          ],
        }
      : {
          fault: {
            code: "unknown-note-tone",
            values: { tone: attributes["tone"] ?? "" },
          },
        },
};

const markdown = createMarkdown({ directives: [note] });
```
