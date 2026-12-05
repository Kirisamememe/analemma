# 決めたことと理由(articles の feature)

記事を扱う。記事は単独で作り、単独で編集する素材として自分の表に持つ(`docs/design/content-model.md`)。

## 列

- slug は、公開中・非公開の記事の中で1つにする(下書きを除いた一意の index)。公開サイトが記事を引くキーになる。下書きの slug は、書式も重なりも問わずに保存する(ユーザーが決めた)。書きかけの slug(`my-` など)で、本文ごと保存が失敗しないため。
- 下書きでは、slug・タイトル・日時を null にできる(ユーザーが決めた)。公開状態ごとの形は、contract では `status` の判別共用体で、DB では NULL 可の列と、下書きでなければ3つを必須にする check の制約で表す。Drizzle の行の型は状態で絞れないので、mapper が状態ごとに絞り、公開中・非公開の行に null があれば想定外の失敗にする。
- 未設定は null で表し、空文字列を使わない。日時の列(`timestamptz`)は空文字列を持てず、カバーと概要もすでに null で無いことを表すため。本文は null にせず、今のまま空文字列を許す(空が2通りにならないため)。
- ID は PostgreSQL 18 の `uuidv7()` で作る。
- 日時(`datetime`)は、公開中・非公開の記事では必須で、PostgreSQL の `timestamp with time zone` 型で持つ(ユーザーが決めた)。記事コレクションや管理用 API の一覧の並び順に使う。contract では時差付きの ISO 8601 を受け、PostgreSQL の `timestamptz` が受け付けない 0000 年と、UTC で `0001-01-01T00:00:00.000Z` より前になる日時は断る。既存の `date` 列からの移行では、DB セッションの時差に依存しないよう UTC の午前0時(`AT TIME ZONE 'UTC'`)として変換する。
- カバーの画像(`cover_image_id`)は任意で、画像の表への外部キーを張らない。使用中の画像も非公開・削除でき、画像を消した後も記事の編集や保存を止めないため(ページモジュールの画像の項目と同じ方針)。保存のときは UUID の形だけを確かめる。
- 概要(`summary`)は任意とし、無いときは null にする。
- 本文(`body`)は Markdown の文字列をそのまま持つ。保存のときは、改行とタブを除く制御文字・対になっていないサロゲート・長さの上限だけを contract で確かめ、許可していない HTML や存在しない画像の ID・directive の誤りで保存を止めない(`docs/design/editor.md`)。書き始めの下書きを作れるよう、空文字列も許す。上限は、日本語の UTF-8 でも HTTP の本文の上限(1 MiB)に収まる 30 万文字にする。

## 公開状態

- 記事の公開状態は、1つの列(`status`)に `article_status` の enum で持つ(ユーザーが決めた)。値は下書き(`draft`)・公開中(`published`)・非公開(`unpublished`)の3つ。新しい記事は `draft` で作る。既存の記事の移行では、`published_at` が null の行は過去の公開履歴を判別できないため `draft`、非 null の行は `published` とする。
- 公開状態の判定は `queries/articles.query.ts` の `isPublished` と `matchPublished` だけで行う。
- `publishedAt` は「最後に公開した日時」として持ち、DB の check の制約は掛けない(ユーザーが決めた)。まだ公開したことが無ければ null。`publish` で `status` を `published` に変えたときに現在時刻を入れ、すでに公開中の記事に `publish` し直しても変えない。`unpublish` で `status` を `unpublished` に変えても `publishedAt` は消さずに残し、再び `publish` したときに現在時刻へ更新する。
- `updatedAt` は、slug・タイトル・日時・カバー・概要・本文を変えたときだけ進め、公開状態の切り替えでは進めない。同じ値のまま保存し直したときも進めない(書き換えの UPDATE の中で、前の値と比べる)。

## 保存

- 記事の内容を書くのは、`editing/queries/save-article.query.ts` の `saveArticle` だけにする(作成と書き換えの両方)。ページモジュールと同じく、編集履歴のような保存に伴う処理を後から同じトランザクションに足せるよう、書き込みの経路を1つに集約する。
- 下書きを公開中・非公開にするとき(`publish`・`unpublish`)と、公開中・非公開の記事を書き換えるときは、slug・タイトル・日時がそろい、slug が書式に合い、ほかの公開中・非公開の記事と重ならないことを確かめる(`editing/listing-problems.ts`)。足りないか書式の合わない項目は、項目の名前を添えて `INCOMPLETE_ARTICLE` で返し、重なりは `SLUG_TAKEN` で返す。下書きの保存では確かめない。slug の書式は contract の `articleSlug` で確かめ、server に写さない。
- 記事の表は1記事1行のまま保ち、編集履歴を足すときは保存のトランザクション(`saveArticle`)の中で `article_revision` に写しを残す。下書きは、一旦ローカルに保存するか、`article_revision` に状態を足して流用する想定。消した記事の履歴の扱いは、編集履歴を足すときに決める。

## 並び順

- 管理用 API の一覧(`admin.articles.list`)は下書き(`draft`)を返さず、公開中(`published`)と非公開(`unpublished`)の全件を日時の新しい順(`datetime` の降順)、同じ時刻なら作った順の逆(時刻順の `uuidv7()` である ID の降順)に並べて返す。本文(`body`)は読まない。管理画面の記事一覧はページ送りの無い百数十件規模のため、状態・タグの絞り込み・並び替え・件数集計は server ではなく管理画面側で行う(記事コレクションなど公開サイト向けの絞り込みを足すときは `matchTagFilter` を使って server 側で行う)。
- 下書きは管理画面の下書きの棚で別の並び順・形(本文の書き出し `opening` を含む)で扱うため、`admin.articles.drafts` に分けた。下書きを `updatedAt` の降順、同じなら ID の降順に並べて全件返す。
- 下書きの `opening` は、`src/platform/markdown/parse-markdown.ts` で `@analemma/markdown-parser` により構文木を作り、`features/articles/reading/to-article-opening.ts` で見出しや強調の記号・リンクの URL・画像・directive・コードの囲みを除いて空白を1つにつめ、先頭160文字(サロゲートペアを割らない)に切り詰める。本文が空なら空文字列にする。
- `list` と `drafts` が返すカバー(`cover`)は、画像の公開状態を問わず1回の query でまとめて引き、記事ごとに引かない。カバーが未設定か画像が無い(消えた)ときは null にする。

## 削除

- 記事の削除は、物理削除にする(ページモジュール・画像と同じ方針)。

## 記事に付けるタグ

- 記事に付けたタグは `article_tag_assignment` に持ち、管理用 API の一覧・取得・書き換え・公開状態の切り替えで `tags` として返す。並び順は `features/tags/queries/tag-order.query.ts` の `articleTagOrder` で決め、固定タグを先に、普通のタグはその型(記事)で付けている件数の多い順、同じ件数なら作った順(ID の昇順)にする。
- 取得(`get`)は、Drizzle の relational query 1回の SQL で記事の行と記事での並び順のタグを同じスナップショットから読む。一覧(`list`・`drafts`)は、記事とタグの読み取りに加えてカバー画像を1回の query でまとめて引くため、`repeatable read` の読み取り専用トランザクションで同じスナップショットから読む。
- タグの付け外しは、記事の内容の保存とは別の procedure(`addTag`・`removeTag`)にする。記事の行をロックしてからタグの行に `FOR KEY SHARE` を取り、タグの削除と競合しても使用中のタグが消えないようにする。タグの付け外しでは `updatedAt` を進めない。
- 書き換え・公開・非公開では、同じトランザクションの中で記事の行をロックしてタグを読み取ってから更新することで、タグの整合を保ちつつ書き込みだけが確定して 500 になるのを防ぐ。

## 公開 API

- 公開 API(`public.articles.get`)は、slug で公開している記事を引き、見つからない記事と公開していない記事を区別せず `NOT_FOUND` を返す。
- カバーは、設定していなければ `null`、指す画像が非公開か無ければ `{ available: false }`、公開している画像が取れれば `{ available: true, image }` で返す(ページモジュールの画像の項目と同じ形)。
- 本文が使っている画像の ID は、`src/platform/markdown/` を通して `@analemma/directives` から取り出し、UUID の形のものだけで画像を引く。形の違う ID(`::image{#foo}` など)は `uuid` の列への問い合わせに渡さず、無い画像と同じに扱う。
- カバーと本文の画像は、ID を小文字にそろえて重複を除き、1回の query でまとめて引く。出力の `images` には本文が使っている公開画像だけを、本文に書いた ID をキーにして入れる(カバーだけの画像は `images` に入れない)。
- 載っている一覧(`listedIn`)は、記事コレクションと一緒に足すため、今は返さない。空の配列を返すと、載っている一覧に無い記事を 404 にする公開サイトで、すべての記事が 404 になるため。

## 割り切ったこと

- **公開と書き換えの slug の競合**:公開中・非公開にするときと、公開中・非公開の記事の slug を書き換えるときは、ほかの公開中・非公開の記事に使われていないかを確かめてから書く。同時に2つの記事を同じ slug で公開中・非公開にすると、後の方が一意の index で失敗し、500 とログになる。管理者は1人で、ミリ秒の差で同じ slug の2つの記事を公開することはまず無い。
