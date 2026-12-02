# 決めたことと理由(articles の feature)

記事を扱う。記事は単独で作り、単独で編集する素材として自分の表に持つ(`docs/design/content-model.md`)。

## 列

- slug は、記事の全体で1つにする。公開サイトが記事を引くキーになる。
- ID は PostgreSQL 18 の `uuidv7()` で作る。
- 日付(`date`)は必須で、`YYYY-MM-DD` の形式を PostgreSQL の `date` 型で持つ。記事コレクションや管理用 API の一覧の並び順に使う。PostgreSQL の `date` 型が受け付けない 0000 年は、contract で断る。
- カバーの画像(`cover_image_id`)は任意で、画像の表への外部キーを張らない。使用中の画像も非公開・削除でき、画像を消した後も記事の編集や保存を止めないため(ページモジュールの画像の項目と同じ方針)。保存のときは UUID の形だけを確かめる。
- 概要(`summary`)は任意とし、無いときは null にする。
- 本文(`body`)は Markdown の文字列をそのまま持つ。保存のときは、改行とタブを除く制御文字・対になっていないサロゲート・長さの上限だけを contract で確かめ、許可していない HTML や存在しない画像の ID・directive の誤りで保存を止めない(`docs/design/editor.md`)。書き始めの下書きを作れるよう、空文字列も許す。上限は、日本語の UTF-8 でも HTTP の本文の上限(1 MiB)に収まる 30 万文字にする。

## 公開状態

- 新しい記事は、公開していない状態で作る。
- 公開状態は `publishedAt` の有無で持つ。公開状態の判定は `queries/articles.query.ts` の `isPublished` と `matchPublished` だけで行う。

## 並び順

- 管理用 API の一覧は、日付の新しい順(`date` の降順)、同じ日付なら作った順の逆(時刻順の `uuidv7()` である ID の降順)に並べる。
- 一覧は、本文(`body`)を読まない。

## 割り切ったこと

今はない。
