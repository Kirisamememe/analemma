# @analemma/markdown-theme

記事の本文の見た目の変数(CSS の custom property)と、その既定の値の package。

- 本文の見た目は、CSS の変数で受ける。変数を指定しなければ、この package の既定の値になる。
- エディタ(`@analemma/markdown-editor`)と、HTML の見た目(`@analemma/markdown-html` の `style.css`)は、この変数を読む。公開ページとエディタに同じ値を指定すれば、同じ見た目になる。
- 特定の実行環境にも、UI の framework にも依存しない。このリポジトリのほかのワークスペースを import しない。

## 使い方

既定の値を、CSS で読み込む。エディタと HTML の見た目は、既定の値を持つので、読み込まなくても描ける。自分の CSS で、`var(--markdown-ink)` のように変数を読むときに読み込む。

```css
@import "@analemma/markdown-theme/theme.css";
```

色と書体を、自分の値で上書きする。

```css
.markdown {
  --markdown-background: var(--color-surface);
  --markdown-ink: var(--color-fg);
  --markdown-muted: var(--color-fg-muted);
  --markdown-accent: var(--color-primary);
  --markdown-tint: var(--color-surface-2);
  --markdown-line: var(--color-line);
  --markdown-font: var(--font-sans);
  --markdown-font-mono: var(--font-mono);
}
```

- 既定の値は、Tailwind の `theme` の layer の `:root` にある。layer の外か、後の layer で指定した値が勝つ。
- 色の既定の値は、明るい配色と暗い配色の両方を持つ(`light-dark()`)。`color-scheme` で切り替わる。
- 本文の配色を替えるなら、基本の6色をすべて指定する。`--markdown-background` には、不透明な色を指定する。

## 変数

### 基本の変数

| 変数                     | 中身                                     | 既定の値(1rem が 16px のとき)            |
| ------------------------ | ---------------------------------------- | ---------------------------------------- |
| `--markdown-background`  | 本文の背景の色                           | 白(暗い配色では、黒に近い灰色)           |
| `--markdown-ink`         | 本文の文字の色                           | 黒に近い灰色(暗い配色では、白に近い灰色) |
| `--markdown-muted`       | 控えめな文字の色                         | 灰色                                     |
| `--markdown-accent`      | リンク・脚注の参照・チェックボックスの色 | 青                                       |
| `--markdown-tint`        | コードと、表の見出しの背景の色           | 文字の色を、薄く透かして重ねた色         |
| `--markdown-line`        | 引用の線・表の罫線・水平線の色           | 文字の色を、透かして重ねた色             |
| `--markdown-font`        | 本文の書体                               | system-ui                                |
| `--markdown-font-mono`   | コードの書体                             | ui-monospace                             |
| `--markdown-font-size`   | 本文の文字の大きさ                       | 16px                                     |
| `--markdown-line-height` | 本文の行の高さ                           | 32px                                     |
| `--markdown-measure`     | 本文の行の長さの上限                     | 640px                                    |
| `--markdown-space`       | 余白の単位。余白の多くは、この値の整数倍 | 4px                                      |

色と書体の正確な値は、`theme.css` にある。

### 文字の大きさと間隔

| 変数                                                         | 中身                             | 既定の値(1rem が 16px のとき) |
| ------------------------------------------------------------ | -------------------------------- | ----------------------------- |
| `--markdown-h1-font-size`・`--markdown-h1-line-height`       | レベル1の見出し(h1)              | 28px・40px                    |
| `--markdown-h2-font-size`・`--markdown-h2-line-height`       | レベル2の見出し(h2)              | 22px・32px                    |
| `--markdown-h3-font-size`・`--markdown-h3-line-height`       | レベル3の見出し(h3)              | 18px・28px                    |
| `--markdown-h4-font-size`・`--markdown-h4-line-height`       | レベル4以下の見出し(h4〜h6)      | 16px・24px                    |
| `--markdown-code-font-size`・`--markdown-code-line-height`   | コード                           | 14px・21px                    |
| `--markdown-small-font-size`・`--markdown-small-line-height` | 表と、画像の下のキャプション     | 14px・28px                    |
| `--markdown-label-font-size`                                 | 脚注の参照と、コードの言語の名前 | 12px                          |
| `--markdown-gap`                                             | ブロックどうしの間隔(空行の高さ) | 16px                          |
| `--markdown-gap-after-heading`                               | 見出しと直後のブロックの間隔     | 12px                          |
| `--markdown-h2-space-before`・`--markdown-h3-space-before`   | レベル2と3の見出しの上に足す余白 | 24px・16px                    |

見出しと、表と画像のキャプションの中の、インラインコードの大きさは、周りの文字の大きさから決まる(見出しでは 2px、表とキャプションでは 1px 小さい)。表の行の高さと上下の余白、画像の上の余白は、変数にしていない。エディタが、描く前の高さの見積もりに使うため。

### ソースエディタの色

基本の6色を替えても、Markdown のシンタックスハイライトの色は変わらない。背景に合わせてその色も替えるときは、次の変数を指定する。

| 変数                         | 中身                                               |
| ---------------------------- | -------------------------------------------------- |
| `--markdown-syntax-mark`     | Markdown の記号、箇条書きの番号                    |
| `--markdown-syntax-heading`  | 見出しとリンクの文字                               |
| `--markdown-syntax-emphasis` | 強調、取り消し線、directive の名前                 |
| `--markdown-syntax-url`      | URL、参照リンクの名前、引用、directive の属性      |
| `--markdown-syntax-code`     | インラインコード、コードフェンスに書いた言語の名前 |

### 部分ごとの色

指定しなければ、基本の変数の色になる。

| 変数                               | 中身                           | 指定しないとき      |
| ---------------------------------- | ------------------------------ | ------------------- |
| `--markdown-heading`               | 見出しの文字                   | 周りの文字の色      |
| `--markdown-link`                  | リンクの文字                   | `--markdown-accent` |
| `--markdown-bullet`                | 箇条書きの記号(番号は含まない) | `--markdown-muted`  |
| `--markdown-caption`               | 画像の下のキャプション         | `--markdown-muted`  |
| `--markdown-code-ink`              | コードの文字                   | 周りの文字の色      |
| `--markdown-code-background`       | コードの背景                   | `--markdown-tint`   |
| `--markdown-quote-ink`             | 引用の文字                     | `--markdown-muted`  |
| `--markdown-quote-line`            | 引用の線                       | `--markdown-line`   |
| `--markdown-table-line`            | 表の罫線                       | `--markdown-line`   |
| `--markdown-table-head-background` | 表の見出しの背景               | `--markdown-tint`   |

## JS から使う

見た目を JS で組む側(エディタと、HTML の見た目)は、変数と既定の値を JS で読む。

```ts
import { cssValue, markdownVariables } from "@analemma/markdown-theme";

const color = cssValue(markdownVariables.link);
// "var(--markdown-link, var(--markdown-accent, light-dark(#2f6feb, #7fabff)))"
```

- `cssValue` は、変数が指定されていなければ、既定の値か、fallback の変数を使う CSS の値を返す。`theme.css` を読み込まなくても、同じ値になる。
- `rem` は、1rem が 16px のときの px の値を、rem の長さにする。`spaces` は、余白の単位の整数倍を作る(`spaces(4)` は `calc(var(--markdown-space, 0.25rem) * 4)`)。
- エディタと HTML の見た目の両方が当てる、部分ごとの大きさ(箇条書きの字下げ・角の丸み・インラインコードの余白など)は `markdownSizes`、文字の太さは `markdownFontWeights` で出す。変数ではないので、CSS では上書きできない。
- 表の行の高さと上下の余白、画像の上の余白と高さの上限は、数値の定数(`TABLE_ROW_HEIGHT`・`TABLE_PADDING_BLOCK`・`FIGURE_PADDING_TOP`・`FIGURE_MAX_HEIGHT`。1rem が 16px のときの px)として export する。
- テストでは、`@analemma/markdown-theme/testing` の `findFractionalLengths` で、文字の大きさ・行の高さ・縦の余白が、1rem が 16px のときに整数の px になるかを確かめられる。
