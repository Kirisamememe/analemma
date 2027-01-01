# @analemma/client

公開サイトが使う、型付きの SDK と、種類の定義を送る CLI。npm で公開する(公開の手順は、ライセンスと一緒に決める)。

- `@analemma/contract` にだけ依存し、server のコードを含まない。公開サイトが server の内部を import できないことを、パッケージの依存で保証する。
- SDK は Bun・Node・ブラウザのどれでも動く(npm の形では、ビルドした JS を読む)。CLI(`analemma`)は Node で動かす。

## 種類を定義する

ページモジュールの種類は、プリセット(下の「プリセットの種類」)以外は、公開サイトのコードで定義する。中身の型は、定義から推論される。

```ts
import {
  type KindContent,
  defineKind,
  longText,
  optional,
  repeat,
  text,
  url,
} from "@analemma/client";

export const about = defineKind({
  name: "about",
  label: "自己紹介",
  fields: {
    headline: text({ label: "見出し" }),
    bio: optional(longText({ label: "本文" })),
    links: repeat({
      label: "リンク",
      fields: { name: text({ label: "名前" }), url: url({ label: "URL" }) },
    }),
  },
});

export type AboutContent = KindContent<typeof about>;
```

フィールドの型は `text`・`longText`・`number`・`boolean`・`date`・`url`・`select`・`image`・`articleCollection`・`group`・`repeat`。フィールドは既定で必須で、`optional(...)` で省けるようにする。真偽値のフィールドは省けず、いつも値を持つ。`boolean({ label: "連絡先を出す", default: true })` のように既定値を書け(省くと `false`)、値の無いページは既定値として読む。3つ目の状態が要るなら `select` を使う。フィールドには、これらの関数で作ったものだけを使える(zod のスキーマを直接渡したり、`.min()` などで絞ったりすると、CMS が同じ検査をできないので、`defineKind` が失敗する)。

`image({ label: "写真" })` は画像1枚のフィールド。取得できたかは `available` で判別でき、`true` なら `image` に公開している画像が入る。未入力の任意のフィールドは省かれる。複数の画像を並べるときは `repeat` の中に置く。

`articleCollection({ label: "記事" })` は、管理画面で固定タグを1つ選び、そのタグが付いた公開中の記事を集めるフィールド。記事の要約(slug・タイトル・日時・カバー・概要)が、日時の新しい順の配列で入る。該当する記事が無いときと、選んだタグが固定タグでなくなったときは、空の配列になる。

### 定義を変えるとき

- フィールドを消すのは、いつでもよい。データは CMS に残り、古いサイトに戻しても使える。
- フィールドの型や選択肢を変えたとき、保存済みの値が新しい定義に合わないと CMS が断る。
- 画像の ID を入れた `text` を `image` に移すときは、別のキーで画像のフィールドを足す。同じキーでは定義が通っても、送った直後から公開 API がオブジェクトを返し、文字列を期待する切り替え前のサイトでページを読めなくなる。元のキーと値は、新しいキーを読むサイトに切り替わるまで残す。
- 真偽値のフィールドを足すと、そのキーが無いページでは既定値を使う。同じキーに真偽値が残っていればその値を使い、ほかの型の値が残っていれば定義を断る。
- すでにページモジュールがある種類に必須のフィールドを足すと、CMS が断る。デプロイを2回に分ける。1回目で `optional(...)` のフィールドとして足し、管理画面で各ページにデータを入れてから、2回目で必須にする。

### プリセットの種類

よく使う種類は CMS に組み込んであり、定義を書いたり送ったりしなくても、管理画面でページモジュールを作れる。公開サイトは、読むときに client から定義を import する。

```ts
import { articleList, createAnalemmaClient } from "@analemma/client";

const cms = createAnalemmaClient({ url: "http://127.0.0.1:8788" });
const page = await cms.pageModules.get(articleList, "notes");
```

- `articleList`(`article-list`。記事一覧)は、省ける説明(`description`)と、固定タグで集めた記事(`articles`)を持つ。
- プリセットの定義は変えられず、送る配列に入れると CMS が断る。違う形が要るときは、別の名前の種類を定義する。

## 公開しているページを読む

公開サイトのサーバーから、CMS の内部用のポートの公開 API を呼ぶ。

```ts
import { createAnalemmaClient } from "@analemma/client";

const cms = createAnalemmaClient({ url: "http://127.0.0.1:8788" });
const page = await cms.pageModules.get(about, "about");
```

公開していないページと、無いページは、どちらも `undefined` になる。slug の形(英小文字と数字の kebab-case、100文字まで)に合わない名前も、公開 API を呼ばずに `undefined` を返すので、URL の一部をそのまま渡し、`undefined` なら 404 にすればよい。

## 公開している記事を読む

同じ client の `cms.articles.get(slug)` で記事を取得する。見つからなければ `undefined` になる。記事と、記事コレクションのフィールドが返す記事の要約には、その記事が載っている一覧の `listedIn` が、公開しているページモジュールの種類と slug の配列で入る。

- 記事のページは、`listedIn` にその URL の一覧が無ければ 404 にする。
- 記事のページを持つ種類だけを見て、その先頭を canonical URL に使う。配列はページモジュールを作った順なので、タグを並べ替えても変わらない。

## 公開している画像を読む

同じ client の `cms.images.get(id)` で画像を取得する。見つからなければ `undefined` になる。画像の `deliveryImages` には、ブラウザで読める絶対 URL と幅・高さが幅の昇順で入る。

## 種類の定義を送る

本番のデプロイのときに、新しいサイトに切り替える前に流す。定義のファイルは、`defineKind` で作った種類の配列を default export する。

```bash
analemma push-kinds ./src/lib/kinds.ts --url http://127.0.0.1:8788
```

- `ANALEMMA_DEPLOY_TOKEN` に、管理画面で発行したデプロイ用のトークンを入れておく。デプロイの仕組み(CI の secret など)から渡し、コマンドラインに書かない(シェルの履歴に残る)。
- URL は、`--url` か環境変数 `ANALEMMA_URL` で渡す。
- CMS が断ると(既存のページが新しい定義に合わないときなど)、合わないページを標準エラーに書き、0 でない終了コードで終わる。その終了コードで、デプロイが止まる。
- 定義のファイルを TypeScript で書くときは、Node 22.18 以上で実行する(型を取り除いて読み込む)。定義のファイルの import は、Node が読める形(パッケージ名か、拡張子付きの相対パス)にする。

## 開発

```bash
bun run build
```

`dist/` に、SDK(`index.js` と型)と CLI(`cli/main.js`)を書き出す。SDK の型が読む contract の型(`packages/contract/dist/types/`)も作り直す。開発の間は、公開サイトから、このフォルダをつないで使う。

npm から入れるのと同じ形で、公開サイトに入れて試すときは、`packages/contract` と `packages/client` で、それぞれ固める(`prepack` が build する)。

```bash
bun pm pack --destination <置き場所>
```

公開サイトでは、client の `.tgz` を依存に書き、contract の `.tgz` を、client が依存する `@analemma/contract` の代わりに入れる(npm にまだ無いため。Bun では `overrides` に書く)。
