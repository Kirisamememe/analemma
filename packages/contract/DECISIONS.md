# 決めたことと理由(contract)

## 管理用 API のタグと一覧

- タグの一覧の API は `admin.tags.list` の1つだけにし、`tags/` に置く(ユーザーが決めた)。画像・記事・タグ管理の画面が、どれもこれを読む。呼ぶ側は、件数を数える範囲(`scope`)を必ず渡す。省けるようにすると、渡し忘れた画面にすべての素材の件数が届く。
- 素材(`images`・`articles`)を選んだときは、ID・名前・固定タグか(`adminTag`)だけを、その素材での件数の順に返し、件数は返さない。記事の画面に画像の情報を、画像の画面に記事の情報を混ぜない(ユーザーが決めた)。応答の形に件数を入れる場所が無いので、server が誤って付けても、出力の検証が取り除く。素材ごとの件数は、画像はチップの枚数を `admin.images.counts` が、記事は手元の全件から管理画面が数える。
- すべて(`all`)を選んだときだけ、素材ごととページモジュールの件数(`usage`)を返す。タグ管理が、どこにも使っていないタグだけに削除を出すため。サムネイルは返さない(ユーザーが決めた)。
- 固定タグかどうか(`pinned`)は一覧でだけ返し、画像や記事に付けたタグには載せない。タグの固定を解除する・固定タグを並べ直す API を呼ぶ側は、一覧の `pinned` で今の固定タグを知る。画像への付け外しは `existingTag` を共通の base とし、画像かタグが消えていれば、どちらの操作も `NOT_FOUND` を返せるようにする。
- `tags/` はすべての素材が使う土台にし、`images/` と `articles/` が `tags/` を import する。`tags/` は素材のフォルダを import しない(フォルダの間の循環として、`tooling/structure/` のテストが止める)。素材に固有の範囲(公開中に限るか)や配信用の画像の定義が要るものは、素材のフォルダの API に置く。
- タグを付ける素材(`tagMaterial`)は、使用件数のプロパティの名前から作る。素材を足すときに、名前と件数のプロパティの片方だけを足せない。ページモジュールは素材ではない(`GLOSSARY.md`)ので、件数(`tagUsage`)と、数える範囲(`tagScope`)にだけ入れる。
- 画像のチップに出すタグごとの枚数(`byTag`)は、同じ列に並ぶ「すべて」「タグ無し」と一緒に、画像の枚数(`admin.images.counts`)で返す。公開中に限るかを受けて数えるのは画像の決まりなので、タグの API に持たせると、`tags/` が画像の公開状態を知ることになる。
- 一覧・枚数・前後移動でタグ条件の定義を共有する。タグの ID を省くか空の配列を渡すとタグで絞り込まない。`untagged` を渡すとタグ無しを表す。選んだ UUID は小文字にそろえて重複を除く。同じタグを大小文字の違う ID で選んでも、「すべて含む」の判定で2件に数えないため。
- アップロード順(`uploaded`)の cursor は従来どおり UUID とし、撮影日時順(`taken`)だけ `画像ID:撮影日時` にする。最初の `:` で区切るので、撮影日時の時刻に含まれる `:` をそのまま読める。撮影日時が null なら区切りの後を空にする。撮影日時は時差を含まない現地の日時(`imageTakenAt`、0001 年以降で末尾に `Z` を持たない ISO 8601)で検証し、指定の並び順と cursor の形式が合わなければ、入力エラーにする。cursor を作る `writeImageCursor` と読む `readImageCursor` は並べて置き、server と管理画面の fake の server は、この形を書き写さない。
- 直接アップロードではファイル名から `defaultImageTitle` で既定のタイトルを作り、長いファイル名や制御文字を含む名前も無題に落とさず可能な限りタイトルとして活かせるよう、パス区切り・拡張子・制御文字を除いて上限に収めて検証する(有効な文字が残らない名前だけ null)。Dropbox からの取り込みではタイトルを null で登録する。

## 記事の公開状態ごとの形

- 公開中・非公開の記事に欠かせないフィールド(slug・タイトル・日時)と、その書式は、`listedArticleFields` に1度だけ書く。公開中・非公開の記事の要約の形、足りないフィールドのエラーが返すフィールドの名前(`incompleteArticleField`)、公開中・非公開にする前に確かめる関数(`checkListedFields`)は、そこから作る(ユーザーが決めた)。server と管理画面の fake の server は、この関数で確かめ、フィールドや書式を書き写さない。欠かせないフィールドを足したときに、確かめる側の直し忘れで、公開が想定外の失敗になるのを防ぐため。
- 作成と書き換えの入力(`articleContent`)は、本文を含む下書きの形(`draftArticleDetail`)から、書き換えられるフィールドを選んで作る。公開中・非公開の記事の書き換えでも入力は同じ緩い形にし、server が保存してある公開状態を見て確かめる(エージェントが決めた)。編集の途中でほかの画面から公開されても、同じ入力のまま送れるため。

## 文字列に使える文字の決まり

- 1行の文字列・複数行の文字列・kebab-case の決まり(正規表現と、合わないときの文言の組)と、対になっていないサロゲートの確かめ方は、`src/text-rules.ts` に1度だけ書き、各スキーマはそこから作る。スキーマごとに写すと、使える文字や文言を変えるときに直し忘れが起き、同じ用途の文字列なのに断り方が食い違うため。
- `src/text-rules.ts` は index から export しない。server・管理画面・client が使うのは決まりを足したスキーマで、決まりそのものを npm の形に出すと、contract の中の都合で変えにくくなるため。
- 足す関数は2つに分ける(エージェントが決めた)。`checkText` は決まりとサロゲートを、`matchRule` は決まりだけを確かめる。kebab-case の決まりは ASCII しか受けないので、サロゲートの確かめ方まで足すと、同じ値に2つ目の文言が出るため。
  - 記事の slug(`articleSlug`)は、下書きの slug(`articleDraftSlug`)に `matchRule` で kebab-case の決まりを足して作り、改行・制御文字・サロゲートは下書きの slug の分で確かめる。公開中・非公開の記事の書き換えも下書きの slug で受けるので(上の「記事の公開状態ごとの形」)、記事の slug が下書きの slug に必ず通る形にしておくため。そのため、kebab-case に合わない値には、下書きの slug の文言と kebab-case の文言が並ぶことがある(ページモジュールの slug は kebab-case の文言だけ)。
- 正規表現の後にサロゲートを確かめる順と文言は、使うスキーマを表に並べたテスト(`src/__tests__/text-rules.test.ts`)で確かめる。

## 種類を定義する関数(`define-kind/`)

- `defineKind` とフィールドの関数は、client でなく contract に置く。プリセットの種類(下の「プリセットの種類」)を同じ関数で書き、server からも読めるようにするため。client に置くと、公開サイト向けの SDK を server が import することになり、依存の向きが逆になる。定義の JSON を別に書くと、中身の型と定義の2か所に同じ形を書くことになる。
- `kinds/` の中に入れず、隣のフォルダにする。フィールドの関数は記事の要約の形(`articles/`)を読み、記事の要約は、載っている一覧の種類の名前(`kinds/`)を読むので、同じフォルダにすると依存が循環する。
- 種類の定義は、公開サイトのコードを正とし、`defineKind` で書く。型は TypeScript が定義から推論し、型を書き出すコマンドは作らない(ユーザーと決めた)。
- フィールドは zod のスキーマにする。フィールドの関数(`text` など)は、値のスキーマ(`content-values.ts`)を `clone()` して返し、そのスキーマをキーにして、フィールドの定義(キーを除いたもの)を `WeakMap` に入れる。`defineKind` は、フィールドの並びをそのまま `z.object` に渡して中身のスキーマにし、`WeakMap` からフィールドの定義を読んで、CMS に送る定義を作る。
  - 中身の型は、zod の推論から得る。定義の JSON から型を計算する型を別に書くと、型と検査が別々の場所にあることになり、両者が合っていることを型検査で確かめられない(最後にキャストが要る)。
  - 真偽値のフィールドの関数(`boolean`)は、値のスキーマに既定値を付けた(`.default()`)スキーマを返す。中身の型は、値の無いページでも boolean になる。`optional` で包むと、型でも、実行したときも断る(server の kinds の `DECISIONS.md`)。
  - フィールドの関数で作っていないスキーマ(素の zod や、`.min()` などで絞ったもの)は、`defineKind` で失敗させる。公開サイトだけにある検査を、CMS は知らずに保存してしまうため。
- `defineKind` は、作った定義を `kindDefinition` で検査する。CMS が断る名前や入れ子を、デプロイを待たずに、定義を読み込んだ時点で知らせる。
- 公開サイトの中身のスキーマと、CMS が定義の JSON から作るスキーマ(`toContentSchema`)が、画像と記事コレクション以外の値を同じように扱うことを、テストで確かめる。この2つは、CMS が保存時に ID の形を検査し、client は公開 API が返した値を検査する。
- `defineKind`・`group`・`repeat` は、渡されたフィールドのオブジェクトをコピーしてから、定義とスキーマを作る。渡したオブジェクトを後から書き換えると、CMS に送った定義と、公開サイトの中身のスキーマが食い違うため。symbol のキーのフィールドは、定義に入らないので断る。
- フィールドの順は、`fields` のオブジェクトに書いた順にする。CMS には配列で送る(jsonb がキーの順を保たないため。server の kinds の `DECISIONS.md`)。

## 中身を公開用の値に置き換える関数(`published-page/`)

- 中身が指す ID を集める `collectContentReferences` と、ID を置き換える `resolveContent` は、server と管理画面の両方が使うので contract に置く。どちらも定義と中身だけを読む純粋な関数で、置き換える値は呼び出し元が渡す。別々に書くと、フィールドの型を足したときに、管理画面が見せる形と公開 API の形が食い違う。
- `page-modules/` に入れず、隣のフォルダにする。公開用の値の contract は記事の要約の形(`articles/`)を読み、記事の要約はページモジュールの slug(`page-modules/`)を読むので、同じフォルダにすると依存が循環する。

## プリセットの種類(`presets/`)

- よく使う種類の定義を、`defineKind` で作った値として置く。server は `presetKinds` の定義を DB に保存し、公開サイトは client から `articleList` などを import して、中身の型と検査に使う。1つの値を両方が読むので、CMS のフォームと公開サイトの型が食い違わない(`docs/design/content-model.md` の「プリセットの種類」)。
- 今ある種類を変えるときは、その種類のページモジュールが新しい定義に合う形に限る(省けるフィールドを足すなど)。合わない形に変えるなら、同じリリースの migration で中身を直す。server は起動するときに、ページモジュールを検査せずに定義を替えるため。
- 記事一覧(`articleList`)の説明は、無い一覧も多いので省けるようにする。記事は、条件の無い一覧に意味が無いので必須にする。

## npm で公開する形

client の型(`.d.ts`)は contract を import するので、利用者は client と一緒に contract も入れる(`packages/client/DECISIONS.md` の「npm で公開する形」)。公開の手順はまだ決めていない(リポジトリ直下の `AGENTS.md` の「まだ決めていないこと」)が、`bun pm pack` で、公開するときと同じ `.tgz` に、手を加えずに固められるようにしておく。

- 型は build した `.d.ts`(`dist/types/`)で出し、実行するコードは TypeScript のソース(`src/`)のまま出す。
  - 型をソースのまま出すと、利用者の tsc が、contract のソースを利用者の設定(lib・TypeScript のバージョン・strict の外の検査)で検査する。合わない設定では、利用者の型検査が contract の中で落ちる。`skipLibCheck` が飛ばすのは `.d.ts` だけで、`node_modules` の中の `.ts` は検査する(実測)。`.d.ts` なら、利用者の tsc は宣言を読むだけになる。
  - 実行するコードは、client の利用者には読まれない。client は SDK と CLI の bundle に contract を含めるので、client の JS は contract を import しない。
  - 実行するコードまで build した JS にすると、リポジトリの中(server・管理画面・client のテストと build)にソースを読ませる仕組みが要る。condition で分けるには、Bun は condition を設定のファイルから読まないので、Bun を使うすべてのコマンド(server の起動・テスト・スクリプト)に `--conditions` を付けることになる(実測)。付け忘れたコマンドは、`dist/` に残った古い JS を黙って読む。
- `exports` は、リポジトリの中でだけ使う condition `@analemma/source` と `default` をソースに、`types` を `.d.ts` に向ける。リポジトリの tsc は、`tsconfig.base.json` の `customConditions` でこの condition を読み、`dist/types/` があってもソースを検査する(condition が無いと、`dist/types/` があるときは、その型を読む。実測)。Bun・Vite・Bun の build は `types` を読まないので、`default` のソースを読む。
- `files` は、`dist/types` と、テストを除いた `src` にする。tsconfig とテストは入れない(tsconfig は、パッケージの外の、リポジトリ直下の `tsconfig.base.json` を extends するので、インストール先では extends の参照先が無い)。
- `dist/types/` は、contract の build が作り直す。build は、`bun pm pack` の `prepack` と、client の build が実行する。
  - client のフォルダをつないで使う公開サイト(client の README の「開発」)の tsc は、client の `.d.ts` から、contract の `types` の `.d.ts` を読む。client を build し直すたびに contract の `.d.ts` も作り直し、client の型と contract の型を同じソースにそろえる。
  - 固めた後に `.d.ts` を消す形は採らない。固めるのが途中で失敗すると `postpack` が実行されず、古い `.d.ts` が残るため。
  - build は、先に `dist/types/` を消す。消したソースの `.d.ts` を残さないため。消すのも、tarball に入れるのも `dist/types/` だけにする。`bun pm pack --destination ./dist` で `dist/` に書き出した `.tgz` を、次の build(client の build を含む)で消さず、次の tarball にも入れないため。
- `version` を持たせる。`bun pm pack` と `bun publish` は、client の `workspace:*` を contract の `version` に書き換えるので、無いと client を固められない。`private: true` は、client と同じく、公開するときに外す。
- tarball に、テストを除いたソースと、ソースごとの `.d.ts` と、README と package.json だけが入ること、`exports` の指すファイルがどれも入ること、利用者の TypeScript が読む型が `.d.ts` であること(`exports` の condition の順)を、テスト(`__tests__/pack.test.ts`)で確かめる。client の build が contract の `.d.ts` を作り直すことは、client のテストで確かめる。テストは `bun pm pack` を Bun の API で流すので、`src/`(Bun と Node の API を使えない)の外に置く。
- 固めるテスト(contract と client)は、パッケージを一時フォルダにコピーし、そこで固める。build は `dist/` を消して作り直すので、同じ checkout で check が2つ同時に流れると、互いの `dist/` を消し合って落ちるため。

## 割り切ったこと

- **contract を Node で直に import する利用者**:`default` が TypeScript のソースを指すので、Node は import できない(`node_modules` の中の型を取り除かない。`ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING`)。Bun と、ソースを変換する bundler(Vite など)では動く。公開サイトは client を通して使い、client の JS は contract を import しないので、困る利用者はいない。contract を直に使う利用者が出たら、JS を build して、リポジトリの中で condition を付ける方法と比べ直す。
- **`moduleResolution` が `node16` の利用者**:`.d.ts` の相対 import は拡張子を持たないので、型を解決できない。client と同じ扱いにし、npm で公開する手順と一緒に決める(`packages/client/DECISIONS.md` の「割り切ったこと」)。
