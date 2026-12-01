# 決めたことと理由(markdown)

## package の形

- 場所は `packages/markdown`、パッケージ名は `@analemma/markdown`。本文の形式の名前(Markdown)を、そのまま package の名前にする。
- このリポジトリのほかのワークスペースに依存しない(ユーザーが決めた)。いつでも単独のライブラリとして配れる形に保つため。`package.json` の `dependencies`・`devDependencies`・`peerDependencies` に、`@analemma/` で始まる名前が無いことを、`tooling/structure/` のテストが確かめる。
- 配る形(build するか、npm にどう固めるか)は、まだ決めていない。npm で公開する手順と一緒に決める(直下の `AGENTS.md` の「まだ決めていないこと」)。それまでは、リポジトリの中のワークスペースが、`exports` の指すソース(`src/index.ts`)をそのまま読む。

## 実行環境

- server でもブラウザでも動かすので、`src/` は、Bun・Node・DOM の API を使わない。
- 止める仕組みは2つある。
  - lint。`packages/*/src/**` に、Bun と Node のモジュールとグローバルの制限が掛かる(`tooling/lint/config/workspace-overrides.ts`)。
  - 環境の型を持たない `tsconfig.src.json` での型検査。`typecheck` の script が流す。
- テストは `bun:test` を使うので、`tsconfig.json` にだけ Bun の型を足す。

## 解析

- 解析には、micromark と mdast の utility(`mdast-util-from-markdown` と、GFM と directive の拡張)を、そのまま使う。unified の processor は挟まない。同期の関数だけで済み、途中の構文木を取り出しやすい。remark の plugin は、同じ utility を包んだものなので、読み方は変わらない。
- 構文木は、mdast のまま出す。広く使われている形で、使う側が、mdast と unist の道具をそのまま使える。
- GFM の拡張は、まとめて入れる。打ち消し線だけは、`~~` で囲んだときに限る。`~` 1つで囲んでも打ち消し線にすると、`10~20人、30~40人` の途中が打ち消し線になる。
- 数式・ハイライトを読む拡張は、入れない。書いた文字のまま残る(`docs/design/editor.md` の「使える記法」)。
- frontmatter を読む拡張も、入れない。メタデータとしては読まず、普通の Markdown として読むので、区切りの `---` は水平線に、その間の行は見出しになる。
- 本文の先頭に BOM があると、解析器は、BOM を除いてから読む。構文木の位置は、BOM の分だけ後ろへ直し、渡された文字列の中の位置を指すようにする。
- 誤りは、どの誤りかを表すコードと、位置と、付随する値で返す。位置は、本文の文字列の index(UTF-16 の単位)にする。エディタが持つ位置と同じ単位なので、使う側が換算しなくてよい。

## directive

- 文の途中の directive(`:名前`)は、読まない。directive の文法は、`:` の後ろに、句読点と空白のほかの文字が続くと、名前として読む。そのまま入れると、`10:00`・`Note:this`・`原因:設定` が directive になる。今ある directive は、ブロックの画像だけなので、文の途中の形は、文法ごと外す。文の途中の directive を作るときは、定義にある名前だけを読ませる(名前を先に見て、定義に無ければ、文法が無かったものとして読み進める)。
- ブロックの directive(`::名前` と `:::名前`)は、名前を問わずに読み、定義に無い名前を誤りにする。文字として通すと、名前の打ち間違いに気づけない。
- 定義できるのは、leaf の directive(`::名前`)だけにする。container の directive(`:::名前`)は、どれも、定義に無いものとして扱う。container を使う部品を作るときに、定義できるようにする。
- 定義に無い directive と、書き方を誤った directive は、構文木の上で、書いた文字に戻す。後の処理は、使える directive だけを見ればよくなる。
- container は、最初の行と閉じる行だけを文字に戻し、中身は、読んだまま残す。中身は、普通に書いた本文なので、directive の名前が違うだけで、強調や箇条書きまで文字に戻さない。
- 属性の検査は、定義が持つ(`check`)。属性は文字列だけで、値の無い属性は、空の文字列で渡す。数や真偽として読むのは、定義の側にする。

## 割り切ったこと

まだ無い。
