# @analemma/markdown-editor

記事の本文の編集の package。ソースエディタと、WYSIWYG エディタを、CodeMirror 6 の上に作る。

- 全体の設計は [docs/design/editor.md](../../docs/design/editor.md) にある。
- UI の framework に依存しない。
- 依存するワークスペースは `@analemma/markdown-parser` だけ。本文の文法は`@analemma/markdown-parser/syntax` から受け取る。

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
| `editor.isChanged()`                   | 本文が、最後に保存した本文と違うかを返す。`onChange` の中で呼べば、保存のボタンを切り替えられる |
| `editor.markSaved(保存した本文)`       | 保存した本文を知らせる。保存している間に打った文字は、まだ保存していない変更として残る          |
| `editor.insertBlock(ブロック)`         | カーソルのある行か、その行を含むブロックの隣に、ブロック(`::image{#id}` など)を差し込む         |
| `editor.moveTo(位置)`                  | 本文の中の位置(文字の番号)へ、カーソルを移し、画面の真ん中に出す                                |
| `editor.setSourceWrapping(折り返すか)` | ソースエディタの折り返しを切り替える                                                            |

`insertBlock` と `moveTo` は、最後に操作したエディタに効き、フォーカスを移す。そのエディタが画面に出ていなければ、WYSIWYG エディタに効く。

## 見た目

色・書体と、文字と間隔の基準の値は、CSS の変数で受ける。変数を置かなければ、package が持つ値になる。色の変数を替えると、エディタを作り直さずに、配色が替わる。

### 基本の変数

| 変数                | 中身                                       |
| ------------------- | ------------------------------------------ |
| `--mde-background`  | エディタの背景の色                         |
| `--mde-ink`         | 本文の文字の色                             |
| `--mde-muted`       | 控えめな文字の色                           |
| `--mde-accent`      | リンク・脚注の参照・チェックボックスの色   |
| `--mde-tint`        | コードと、表の見出しの背景の色             |
| `--mde-line`        | 引用の線・表の罫線・水平線の色             |
| `--mde-font`        | 本文の書体                                 |
| `--mde-font-mono`   | コードと、ソースエディタの書体             |
| `--mde-font-size`   | 本文の文字の大きさ                         |
| `--mde-line-height` | WYSIWYG エディタの本文の行間               |
| `--mde-measure`     | 本文の行の長さの上限                       |
| `--mde-space`       | 余白の単位。余白は、この値の整数倍で決まる |

配色を替えるなら、色の6つをすべて置く。`--mde-background` には、透けない色を置く。折り返さないソースエディタを横にスクロールすると、本文が行番号の下を通るため。

フォーカスの枠は、エディタでは描かない。使う側が、エディタを置いた要素の `:focus-within` で描く。

### 部分ごとの色

置かなければ、基本の変数の色になる。

| 変数                          | 中身                                                   | 置かないとき            |
| ----------------------------- | ------------------------------------------------------ | ----------------------- |
| `--mde-heading`               | 見出しの文字                                           | 周りの文字の色          |
| `--mde-link`                  | リンクの文字                                           | `--mde-accent`          |
| `--mde-bullet`                | 箇条書きの記号(番号は含まない)                         | `--mde-muted`           |
| `--mde-caption`               | 画像の下のキャプション                                 | `--mde-muted`           |
| `--mde-code-ink`              | コードの文字                                           | 周りの文字の色          |
| `--mde-code-background`       | コードの背景                                           | `--mde-tint`            |
| `--mde-quote-ink`             | 引用の文字                                             | `--mde-muted`           |
| `--mde-quote-line`            | 引用の線                                               | `--mde-line`            |
| `--mde-table-line`            | 表の罫線                                               | `--mde-line`            |
| `--mde-table-head-background` | 表の見出しの背景                                       | `--mde-tint`            |
| `--mde-caret`                 | カーソル                                               | `--mde-ink`             |
| `--mde-line-number`           | ソースエディタの行番号                                 | `--mde-muted`           |
| `--mde-linked-line`           | WYSIWYG エディタで、もう片方のカーソルのある行を示す線 | `--mde-accent`          |
| `--mde-linked-background`     | ソースエディタで、もう片方のカーソルのある行の背景     | 薄くした `--mde-accent` |

`--mde-font-size` と `--mde-line-height` が変えるのは、本文の文字の大きさと行の高さだけ。見出し・コード・表・脚注の文字の大きさと行の高さは、要素ごとに rem で決めてあり、変数では変わらない。表の行の高さと、画像の上の余白も rem で決めてあり、`--mde-space` には従わない(描く前に、高さを見積もるため)。

## 速さを測る

```bash
bun --cwd=packages/markdown-editor run bench
```

編集中の本文を読む解析器が、本文の全体を読む時間と、1文字打った後に読み直す時間を出す。
