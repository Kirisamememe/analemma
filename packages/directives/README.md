# @analemma/directives

Analemma の本文で使う、directive の定義の package。

- 解析器(`@analemma/markdown-parser`)・HTML への変換(`@analemma/markdown-html`)・エディタ(`@analemma/markdown-editor`)に渡す定義を持つ。この3つは、directive の定義を持たない。
- 今ある directive は、画像(`::image[キャプション]{#画像のID}`)。
- 入口は2つ。`@analemma/directives` は、解析と HTML への変換に渡す定義。`@analemma/directives/editor` は、WYSIWYG エディタに渡す描き方。

## 画像

### HTML にする

```ts
import { imageDirective, imageFigure } from "@analemma/directives";
import { createMarkdown, toHtml } from "@analemma/markdown-html";

const images = new Map([
  [
    "harbor",
    {
      src: "/media/harbor-1280.avif",
      width: 1280,
      height: 853,
      alt: "港の朝",
      sources: [
        { url: "/media/harbor-640.avif", width: 640 },
        { url: "/media/harbor-1280.avif", width: 1280 },
      ],
    },
  ],
]);

const missing = {
  src: "/media/missing-image.svg",
  width: 1200,
  height: 800,
  alt: "画像がありません",
};

const markdown = createMarkdown({
  directives: [
    imageDirective({
      images,
      missing,
      render: imageFigure({ sizes: "(min-width: 48rem) 40rem, 100vw" }),
    }),
  ],
});

const html = toHtml(
  markdown.render(markdown.parse("::image[港の朝]{#harbor}")),
);
```

- `images` は、画像の ID から、URL・幅・高さ・alt を引くための一覧。使う側が、自分の持つ画像から作る。`sources` は、幅ごとに用意した画像の候補で、`srcset` になる。
- `missing` は、一覧に無い画像の所に、代わりに描く画像。キャプションは、そのまま残る。`alt` は、本文の言語に合わせて渡す。
- `render` を省くと、`figure` の中の `img` になる。キャプションがあれば、`figcaption` も置く。`imageFigure` に `sizes` を渡すと、`sources` を持つ画像の `img` に、`sizes` を書く。
- 別の HTML にするなら、`render` に、画像と、`[ ]` の中(HTML の構文木)から、要素を作る関数を渡す。

```ts
imageDirective({
  images,
  missing,
  render: (image, caption) => [
    {
      type: "element",
      tagName: "img",
      properties: { src: image.src, alt: image.alt },
      children: [],
    },
    ...caption,
  ],
});
```

### 解析だけをする

画像の一覧を持たない場面では、書き方だけ(`imageSyntax`)を渡す。

```ts
import { imageSyntax } from "@analemma/directives";
import { createMarkdownParser } from "@analemma/markdown-parser";

const parser = createMarkdownParser({ directives: [imageSyntax] });
const { issues } = parser.parse(source);
```

### 本文が使っている画像の ID を取り出す

```ts
import { imageIds } from "@analemma/directives";

const ids = imageIds(source);
```

- 本文の文字列を渡す。本文に出てくる順に、同じ ID を重ねずに返す。
- 数えるのは、描ける書き方の画像の directive(`::image{#画像のID}`)だけ。ID が無いものと、ほかの属性を書いたものは、数えない。一覧に無い ID も、数える。

### WYSIWYG エディタで描く

```ts
import { imageDrawing } from "@analemma/directives/editor";
import { createMarkdownEditor } from "@analemma/markdown-editor";

const editor = createMarkdownEditor({
  doc: source,
  directives: [imageDrawing({ images, loading })],
});
```

- `images` は、`imageDirective` に渡す一覧と、同じ形。
- `loading` は、一覧に無い ID の所に描く画像。使う側が `onMissing` で ID を受け取り、読み終わったら一覧に足す。

```ts
import { imageBlock } from "@analemma/directives/editor";

editor.insertBlock(imageBlock("harbor", "港の朝")); // ::image[港の朝]{#harbor}
```

- `imageBlock` は、画像の ID とキャプション(Markdown)から、本文に差し込む directive を作る。改行は空白1つにし、釣り合わない角括弧と末尾の backslash を escape する。
- ID が無いもの・ほかの属性を書いたものは、画像にせず、書いた文字のまま出す。

### 誤り

`@analemma/markdown-html` の `findIssues` が返す誤りに、次のコードで出る。書き方の誤りは、解析(`parse`)の誤りにも出る。位置と、付随する値の形は、解析器の README にある。

| コード                        | 何の誤りか                    | `values`            |
| ----------------------------- | ----------------------------- | ------------------- |
| `missing-directive-attribute` | ID が無いか、値が空           | `name`・`attribute` |
| `unknown-directive-attribute` | `id` のほかの属性がある       | `name`・`attribute` |
| `image-not-found`             | 画像の一覧に、ID の画像が無い | `id`                |

- 一覧に無い画像の所には、`missing` の画像が出る。属性を誤ったものは、書いた文字のまま出る。
- `image-not-found` は、定数でも export している(`IMAGE_NOT_FOUND`)。ほかの2つは、解析器が export している。
