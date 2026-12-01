# @analemma/markdown-editor

記事の本文の編集の package。ソースエディタと、WYSIWYG エディタを、CodeMirror 6 の上に作る。

- 全体の設計は [docs/design/editor.md](../../docs/design/editor.md) にある。
- UI の framework に依存しない。
- 依存するワークスペースは、`@analemma/markdown` だけ。

## 使い方

```ts
import { createMarkdownEditor } from "@analemma/markdown-editor";

const editor = createMarkdownEditor({
  doc: "# 見出し\n\n本文",
  onChange: () => {
    save.disabled = false;
  },
});

sourcePane.append(editor.source);
wysiwygPane.append(editor.wysiwyg);

const body = editor.value();

editor.destroy();
```

- `source`(ソースエディタ)と `wysiwyg`(WYSIWYG エディタ)は、要素で返す。置く場所と大きさは、使う側が決める。ソースエディタを隠すなら、`source` を置かない。
- どちらで打っても、もう片方にすぐ出る。取り消しの履歴は、2つで1つ。

## 速さを測る

```bash
bun --cwd=packages/markdown-editor run bench
```

編集中の本文を読む解析器が、本文の全体を読む時間と、1文字打った後に読み直す時間を出す。
