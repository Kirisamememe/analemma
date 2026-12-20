# @analemma/markdown-editor

記事の本文の編集の package。ソースエディタと、WYSIWYG エディタを、CodeMirror 6 の上に作る。

- 全体の設計は [docs/design/editor.md](../../docs/design/editor.md) にある。
- UI の framework に依存しない。
- 本文の文法は `@analemma/markdown-parser/syntax` から、見た目の変数は `@analemma/markdown-theme` から受け取る。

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
- カーソルのある行を、もう片方でも示し、左右で同じ高さに並べる。範囲を選ぶと、触れている行を、すべて示す。手でスクロールすると、もう片方は動かない。
- ソースエディタは、行を折り返す。`wrapsSource: false` を渡すと、折り返さずに、横にスクロールする。後から切り替えるには、`editor.setSourceWrapping(折り返すか)` を呼ぶ。
- エディタの下の端に、本文を覆う要素(文字数の表示など)を重ねるときは、その要素を返す関数を `coveredBottom` に渡す。カーソルを動かしたり打ったりしたときに、カーソルのある行をその要素の上に収める。
- エディタは、見た目を style 要素として文書に足す。CSP が style 要素に nonce を求めるページでは、その nonce を `cspNonce` に渡す。渡さないと、見た目がすべて外れる。
- 引用や箇条書きの中でも、表、画像だけの段落、画像を描く directive を表示する。表のセルを押すと、元の記法のそのセルにカーソルが入る。
- 画像だけの段落(`![alt](URL)`)は、行の上に、画像を描く。
- leaf の directive(`::名前[中身]{属性}`)の行の上に画像を描くには、描き方の一覧を、`directives` に渡す。描き方は、directive の名前(`name`)と、名前と属性を受け取って、描く画像を返す関数(`figure`)の組。画像を返さなければ、書いた文字のまま出る。描き方が変わったら(画像の一覧が変わったときなど)、`editor.setDirectives(描き方の一覧)` で差し替える。

  ```ts
  const editor = createMarkdownEditor({
    doc,
    directives: [
      {
        name: "photo",
        figure: ({ attributes }) => photos.get(attributes.id ?? ""),
      },
    ],
  });
  ```

  Analemma の画像の directive(`::image`)の描き方は、`@analemma/directives/editor` の `imageDrawing` で作る。解析と同じ検査を通った directive だけを描く。

- 箇条書きの項目の中で Enter を押すと、同じ字下げと記号で、次の項目が始まる。番号は1つ進む。中身の無い項目では、入れ子なら1つ外へ出て、一番外なら箇条書きが終わる。
- 引用の中で Enter を押すと、引用の記号が続く。中身の無い行が2つ続いたところで、もう一度押すと、引用が終わる。
- 箇条書きか引用の、中身が始まる位置(記号やチェックボックスの後ろ)で Backspace を押すと、記号がまとめて消える。
- 箇条書きの項目は、Tab で1つ深く、Shift+Tab で1つ浅くなる。動かす項目とその中の行では、字下げのタブ文字が同じ桁数の空白になる。箇条書きの外では、Tab は、字下げの空白を入れ、Shift+Tab は、行の初めの空白を減らす。Tab でフォーカスをエディタの外へ移すには、Esc を押してから Tab を押す。

### 使う側からの命令と、読める状態

エディタを置く側が、保存のボタンや、画像を選ぶ画面を作るのに使う。

| 呼ぶもの                               | すること                                                                                        |
| -------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `editor.value()`                       | 今の本文を返す                                                                                  |
| `editor.length()`                      | 本文の長さ(UTF-16 の単位の数)を返す。本文を文字列にしないので、`onChange` のたびに呼べる        |
| `editor.isChanged()`                   | 本文が、最後に保存した本文と違うかを返す。`onChange` の中で呼べば、保存のボタンを切り替えられる |
| `editor.markSaved(保存した本文)`       | 保存した本文を知らせる。保存している間に打った文字は、まだ保存していない変更として残る          |
| `editor.insertBlock(ブロック)`         | カーソルのある行か、その行を含むブロックの隣に、ブロック(`::image{#id}` など)を差し込む         |
| `editor.moveTo(位置)`                  | 本文の中の位置(文字の番号)へ、カーソルを移し、画面の真ん中に出す                                |
| `editor.focus()`                       | 選択を変えずに、フォーカスだけを移す。書式やリンクの Dialog を、何もせずに閉じたときに呼ぶ      |
| `editor.setSourceWrapping(折り返すか)` | ソースエディタの折り返しを切り替える                                                            |

`insertBlock`・`moveTo`・`focus` は、最後に操作したエディタに効き、フォーカスを移す。そのエディタが画面に出ていなければ、WYSIWYG エディタに効く。

## 見た目

本文の見た目は、`@analemma/markdown-theme` の CSS の変数(`--markdown-*`)で受ける。変数の一覧と既定の値は、[その package の README](../markdown-theme/README.md) にある。

- 変数を置かなければ、既定の値になる。エディタだけを使うなら、`theme.css` を読み込まなくてよい。
- 公開ページと同じ値を置けば、同じ見た目になる。
- 色の変数を替えると、エディタを作り直さずに、配色が替わる。
- `--markdown-background` は、エディタの背景にも使う。透けない色を置く。折り返さないソースエディタを横にスクロールすると、本文が行番号の下を通るため。
- ソースエディタは Markdown の記法を色分けする。色は `@analemma/markdown-theme` の [ソースエディタの色](../markdown-theme/README.md#ソースエディタの色)で変えられる。
- ソースエディタは、`--markdown-font-mono` の書体で、文字の大きさと行の高さを 14px と 21px(1rem が 16px のとき)に決めてある。
- フォーカスの枠は、エディタでは描かない。使う側が、エディタを置いた要素の `:focus-within` で描く。

### エディタだけの変数

置かなければ、本文の見た目の変数から決まる値になる。

| 変数                      | 中身                                                    | 置かないとき                 |
| ------------------------- | ------------------------------------------------------- | ---------------------------- |
| `--mde-caret`             | カーソル                                                | `--markdown-ink`             |
| `--mde-line-number`       | ソースエディタの行番号                                  | `--markdown-muted`           |
| `--mde-linked-line`       | WYSIWYG エディタで、もう片方のカーソルのある行を示す線  | `--markdown-accent`          |
| `--mde-linked-background` | ソースエディタで、もう片方のカーソルのある行の背景      | 薄くした `--markdown-accent` |
| `--mde-padding-top`       | 両方のエディタの、1行目の上の余白                       | `--markdown-space` の6倍     |
| `--mde-source-anchor`     | ソースエディタの本文に付ける、anchor positioning の名前 | 付けない                     |

## 速さを測る

```bash
bun --cwd=packages/markdown-editor run bench
```

編集中の本文を読む解析器が、本文の全体を読む時間と、1文字打った後に読み直す時間を出す。
