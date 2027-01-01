# @analemma/markdown-html

記事の本文の構文木(mdast)を、HTML にする package。

- 本文は、`@analemma/markdown-parser` で解析する。この package は、その構文木を HTML の構文木(hast)と文字列にする。形式と全体の設計は [docs/design/editor.md](../../docs/design/editor.md) にある。
- 特定の実行環境(Bun・Node・ブラウザ)にも、UI の framework にも依存しない。
- このリポジトリのワークスペースのうち、import するのは `@analemma/markdown-parser` と `@analemma/markdown-theme` だけ。
- directive の定義を、1つも持たない。本文で使える directive は、使う側が、定義として渡す。画像の directive(`::image`)の定義は、`@analemma/directives` にある。

## 使い方

### HTML にする

`createMarkdown` に、本文で使える directive の定義を渡す。`parse` が本文を解析し、`render` が、HTML の構文木(hast)を返す。`toHtml` で、HTML の文字列にする。`note` は、下の「directive を足す」で作る定義。

```ts
import { createMarkdown, toHtml } from "@analemma/markdown-html";

const markdown = createMarkdown({
  directives: [note],
  footnotes: {
    heading: "脚注",
    back: (footnote, reference) =>
      `脚注 ${footnote} の参照 ${reference} へ戻る`,
  },
});

const html = toHtml(markdown.render(markdown.parse(source)));
```

- `parse` は、`@analemma/markdown-parser` の `createMarkdownParser` に、同じ directive を渡して作った解析器のもの。返すものは、解析器の README にある。
- `render` には、同じ `createMarkdown` の `parse` が返したものを渡す。別の設定で解析した本文を渡すと、この定義で確かめ直し、定義に無い directive と、構文に誤りのある directive を、書いた文字に戻す。
- 本文に書いた HTML は、許可した要素と属性だけが残る。`toHtml` が返す文字列は、そのまま差し込める。
- directive の定義が返した要素は、許可リストを通らない。定義の中では、本文から来た値(属性)を、そのまま URL や script に入れない。
- `footnotes` を渡さないと、脚注の見出しと、本文へ戻るリンクの名前は、英語になる。
- コードブロックの `pre` には、言語の名前が `data-language` で付く(`<pre data-language="ts"><code class="language-ts">`)。
- 脚注の見出しには、class の `sr-only` が付く。下の `style.css` が、画面から隠す。

### 見た目

HTML の見た目は、`style.css` にある。本文を包む要素に、class の `markdown` を付ける。

```css
@import "@analemma/markdown-html/style.css";
```

```html
<article class="markdown"><!-- toHtml が返した文字列 --></article>
```

- 色・文字・間隔は、`@analemma/markdown-theme` の変数(`--markdown-*`)で上書きする。変数の一覧と既定の値は、その README にある。変数を指定しなければ既定の値になるので、`theme.css` を読み込まなくても描ける。
- 規則は、Tailwind の `components` の layer にあり、selector の詳細度は 0(`:where()`。疑似要素の規則は、要素1つ分)。`utilities` の layer の class と、layer の外の CSS が勝つ。layer の順は `style.css` の先頭で宣言しているので、Tailwind を使わなくても同じ順になる。
- Tailwind の preflight を読み込んでも、見た目は変わらない。
- コードブロックの言語の名前は、`data-language` から、コードブロックの右上に出す。
- `style.css` は、`src/style/markdown-styles.ts` から作る。直したら、`bun --cwd=packages/markdown-html run generate` で作り直す。

### 誤りを探す

`render` は、誤りを返さない。本文の誤りは、`findIssues` で探す。解析の誤りと、HTML にするときの誤りを、本文の順に返す。

```ts
const issues = markdown.findIssues(markdown.parse(source));
```

- `parse` と `render` と同じく、本文の全体を読む。ブラウザで編集中の本文を調べるときは、画面が止まらないように、Worker の中で呼ぶ。
- `render` と同じく、別の設定で解析した本文を、この定義で確かめ直す。書いた文字に戻した directive は、誤りになる。

解析の誤り(解析器の README の「誤り」)に加えて、次の誤りを返す。形は、解析の誤りと同じ。

| コード                      | 誤りの内容                                               | `values`               |
| --------------------------- | -------------------------------------------------------- | ---------------------- |
| `disallowed-html-element`   | 許可していない HTML の要素。描くときに消える             | `element`              |
| `disallowed-html-attribute` | 許可していない HTML の属性か、属性の値。描くときに消える | `element`・`attribute` |

- 許可していない HTML の誤りの位置は、開始タグの範囲。Markdown の記法(リンクなど)から作った要素の誤りは、その記法の範囲。
- directive の定義が返した誤り(`fault`)と、許可していない HTML は、HTML になる所についてだけ返す。どこからも参照されていない脚注の中のものは、返らない。
- コードは、定数でも export している(`DISALLOWED_HTML_ELEMENT` など)。コードの型は `MarkdownHtmlIssueCode`。

### directive を足す

leaf の directive(`::名前[中身]{属性}`)を、定義として渡せる。定義は、解析器の構文の定義(`name` と `check`)に、描き方(`resolve`)を足したもの。

- `check` は、属性を検査して、誤りを返す。誤りのある directive は、書いた文字のまま出る。
- `resolve` は、参照先を取得し、描く関数(`render`)か、描けない理由(`fault`)を返す。`fault` だけを返すと、その directive は何も出さず、誤りの一覧に出る。代わりのものを描くときは、両方を返す。描いたうえで、誤りの一覧にも出る。
- `render` が受け取る `children` は、`[ ]` の中を HTML の構文木にしたもので、許可した要素だけが残っている。
- 同じ名前の directive を2つ渡すと、throw する。

```ts
import {
  type DirectiveDefinition,
  createMarkdown,
} from "@analemma/markdown-html";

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
