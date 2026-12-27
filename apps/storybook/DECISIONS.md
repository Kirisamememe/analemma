# 決めたことと理由(Storybook のアプリ)

管理画面の判断は `apps/admin/DECISIONS.md`、デザインシステム(`packages/ui`)の部品の判断は `packages/ui/DECISIONS.md` にある。

## アプリに切り出す

story と Storybook の設定は、管理画面から切り出し、`apps/storybook` に置く(ユーザーが決めた)。story を部品の隣の `__stories__` に置くと、コードの見通しが悪く、PR でも story のコードが実装と混ざってレビューしにくい。

- 依存の向きは、このアプリ → 管理画面・ui・client だけ。管理画面と `packages/` は、このアプリを import できない。相対 import は lint の `no-cross-workspace-import` が止める。パッケージ名での import は、package.json に依存を書かない限り解決できず、型検査が止める。ほかのワークスペースがこのアプリを依存に書くことは、`tooling/structure/` のテストが止める。
- `src/` には、story とテストだけを置く。story は、管理画面の `src/` と同じ相対パス(`packages/ui/src/` の部品は、その相対パスに `ui/` を付けたパス)に置き、`__stories__` の段は入れない(`packages/ui/src/primitives/button/button.tsx` の story は `src/ui/primitives/button/button.stories.tsx`)。置き場所は `tooling/structure/` のテストが止める。story を描くテストは `src/__tests__/`、DOM を使わない設定のテストは `__tests__/` に置く。
- `@/` は、このアプリでも管理画面の `src/` を指す(`tsconfig.json` の `paths`)。ワークスペースの外はパッケージ名で import する決まり(直下の `DECISIONS.md`)の例外で、story の import(`@/features/...` など)を、切り出す前と同じ書き方のまま保つため。ui は `@analemma/ui/...` で import する(`tsconfig.json` の `paths` で、ui の `src/` に向ける)。依存の向きは、このアプリ → 管理画面・ui・client だけで、`package.json` に書いてある。
- client から import するのは、公開サイトに配る種類の定義(`articleList` など)だけ。ページモジュールの編集画面の story を、公開サイトが実際に使う種類で組むため(ユーザーが決めた)。定義を story に写すと、種類を変えたときに食い違う。client の `exports` は `dist/` を指すので、`tsconfig.json` の `paths` で `src/index.ts` に向け、build を待たずに描く。
- Vite の設定は、管理画面の `vite.config.ts` を builder の `viteConfigPath` で読み、写さない。Tailwind・React Compiler・`resolve` が管理画面と同じになる。`build` は `target` しか引き継がれないので、`viteFinal` で入れ直す(「Storybook」)。
- CSS は、`.storybook/app.css` が、管理画面の `src/app/app.css`(`@analemma/admin/app.css`、内部で `@analemma/ui/app.css` と管理画面固有の `animation.css` を読む)を import して使う。Tailwind は Vite の root(このアプリ)から class を探すので、`app.css` に管理画面のフォルダ全体の `@source` を足す。管理画面を Vite でビルドしたときと同じ範囲(管理画面と ui)を探すので、Storybook の CSS は、切り出す前と同じ規則になる。
- 管理画面の `src/` の外のファイルのうち、このアプリが import するもの(`vite.config.ts` と、テストの `test-setup/field-guide.ts`)は、管理画面の `package.json` の `exports` に挙げ、`@analemma/admin/...` で import する(ワークスペースの外は、パッケージ名で import する決まり)。`.storybook/` は Node が読むので import に拡張子を付け、テストは付けない(lint)。そのため `vite.config` は、拡張子の有る書き方と無い書き方の両方で挙げる。テストの前処理は、ui の package の `test-setup/`(`compile-react.ts`・`register-dom.ts`)を、`bunfig.toml` の `preload` が相対パスで読む。
- 見本の画像(`apps/admin/sample-images/`)は、目録(`src/testing/sample-images/`)と同じ管理画面の側に置き、`staticDirs` が指す。目録は管理画面のテストも使うので、管理画面のコードが、このアプリのファイルを参照しない。`src/` には、`.ts`・`.tsx`・`.css`・`.md` だけを置く決まり(`apps/admin/__tests__/theme.test.ts`)なので、`src/` の外に置く。

## Storybook

部品と画面を、light と dark、言語ごとに見比べるために使う(ユーザーが決めた)。Storybook 10.6(`storybook`・`@storybook/react-vite`・`@storybook/addon-a11y`)で、`bun run storybook` で `http://localhost:6006` に起動する。

- story は CSF 3 で書く。Storybook の文書が勧める形で、CSF Next(factories)は preview の扱いで API が変わりうる。
- story は、管理画面の部品と同じ相対パスに、`<名前>.stories.ts`(JSX を書くなら `.stories.tsx`)で置く(「アプリに切り出す」)。title は `primitives/Button` のように書く。story の中の文は、見本の文なので訳を通さずに書く。
- サイドバーの分類は story の置き場所(管理画面の `src/` と同じ相対パス。ui の package の部品は `ui/` を付けたパス)にそろえる。ui の package の `primitives`・`patterns`・`layout` は同名のルート、`specimens` は `theme`。`components` は `components`、`routes` は `screens`、`features/<名前>` は `features/<名前>` に置く。親フォルダは kebab-case、末尾の部品・画面のグループ名と各 story の export 名は PascalCase にする。たとえば `components/states/RefreshNotice` に `Retrying` を置く。
- 同じ親に、英字の大文字・小文字、ハイフン、アンダースコア、空白の使い方だけが違う別名を置くと、サイドバーで同じものが複数に分かれて見える。Storybook の CSF パーサーで各階層の名前を読み、重なったら両方の名前とファイルをエラーに出す。個別の story はサイドバーに表示する名前で比べる。別の親なら `Form` や `Default` を共有できる。開発起動・story ファイルの編集・index の出力・ビルド・CI のテストで同じ規則を使う。 開発サーバーの `/index.json` は Vite の更新とは別に作られる。Storybook が返す index の各 entry も検査し、直るまで同じ分類の重複をサイドバーへ返さない。
- Storybook の Vite は、管理画面の `vite.config.ts` を `viteConfigPath` で読むが、`build` は `target` しか引き継がず、`server` は上書きする(10.6.8 の配布物で確かめた)。`viteFinal` で `build.target` と `build.cssTarget` を `vite.config.ts` と同じ `BROWSER_TARGET` に入れ直す。入れないと、`storybook build` で `light-dark()` が書き換えられ、`scheme-dark` が効かなくなる(`packages/ui/DECISIONS.md` の「light と dark」)。開発のサーバーの port・`strictPort`・`/api` の proxy は Storybook が上書きするので、ぶつからない。
- head に script を書き込む plugin は、Storybook では外す(`withoutVitePlugins`)。言語と配色はツールバーで選ぶ(既定は light と日本語)。story を包む枠(`.storybook/story-frame.tsx`)は、ツールバーの言語で i18next の instance を作り、React Aria Components の `I18nProvider` もその言語を読む。言語が変わったら `useMemo` で新しい instance を作り、Provider の値を差し替えるので、story の state は残る。`useHtmlPreferences` は、ブラウザが描く前に html の `lang` に story に見える文の言語を、`data-theme` に配色を入れる。
- 部品の story の見本の文は日本語なので、html の `lang` を `ja` にする(`parameters.contentLang`)。ツールバーの言語を `lang` にすると、zh-Hans で、かなが中国語の字体で描かれた(ユーザーが見つけた)。画面の story は訳を出すので、`contentLang: null` にして、ツールバーの言語を `lang` にする(`contentLang` を書かないと、既定の `ja` を引き継ぐ)。`contentLang` を固定しない story では、`useHtmlPreferences` が i18next の `languageChanged` にも追従して html の `lang` を更新する(`localStorage` は書き換えない)。これにより、Storybook 上で画面内の言語セレクトから言語を切り替えたときも、フォント用の `lang` が取り残されない。文字の見本は、見本の文ごとに `lang` を付ける。言語を付けないと、日本語の字体に無い簡体字だけが別の字体に替わり、1つの文の中で字体が混ざった。
- 部品の story は、既定で、Storybook の真ん中に置いた展示用の枠(`.storybook/staged.tsx`。面の色と、地の上に重ねる半透明の線)の中に描く(`parameters.stage`)。小さい部品は枠を中身の大きさにし、幅で見え方が変わる部品(`Notice`・入力欄・`Form`・`Text`・`VStack` など)は決めた幅(`w-story-stage`。`.storybook/app.css` で定義し、32rem か、画面の幅から左右の余白を引いた幅の、小さい方)にする。狭い画面では、枠の中の余白も詰める。枠には `relative` を付け、祖先の全体を押せるリンク(`Link` の `stretched`)の story で、枠の全体を押せる範囲にする。Storybook を SP の幅にしても、部品を実際の幅で見られるようにするため(ユーザーの指摘。固定の 32rem では、375px の画面で枠が横にはみ出した)。画面全体の story(画面・`AppShell`・`Center`)と色・文字の見本は、枠を付けない。枠も寄せも無いと、小さい部品が左上の隅に集まって見えにくかった(ユーザーの指摘)。
- 見た目・大きさ・状態の組み合わせが多い部品(`Button`)は、組み合わせごとに story を分けず、1つの story で1つのことを見比べる表(`comparison-table/`)にする(ユーザーが決めた)。部品を1つだけ描いた story が並ぶと、違いを見比べられない。自由な組み合わせは、先頭の `Default` を Controls で変えて試す。表の部品は story ではないので `src/` に置けず、設定でもないので `.storybook/` にも置かず、専用のフォルダに置く。狭い画面では、表を枠の中で横に送る。
- 部品単体の story(`layout: "centered"`・`layout: "padded"`)には `AppShell`(`ContentContainer`)が無いため、`.storybook/app.css` で `body.sb-main-centered` と `body.sb-main-padded` に `container-type: inline-size` を当て、管理画面の部品の `@sm:`・`@md:` が preview の幅で評価されるようにする。画面全体の story(`layout: "fullscreen"`)には当てず、`AppShell` の実物の `ContentContainer` を確かめる。
- 枠は TanStack Router の route を描かず、`Link` が読む router だけを `RouterContextProvider` で渡す(router は枠ごとに作り、story のあいだで履歴を持ち越さない)。route を描くと、route の境界が story の想定外の失敗を受け止め、Storybook にもテストにも上がらない。
- a11y は `@storybook/addon-a11y` の panel で見る(コントラストを含む)。Vitest を入れていないので、a11y の誤りで落とすテストにはしない。
- Storybook の設定(`.storybook/`)と見比べる表(`comparison-table/`)は、管理画面の製品のコードと同じく、React Compiler が診断を出さずに変換できることを、テスト(`__tests__/react-compiler.test.ts`)で確かめる(理由は `apps/admin/DECISIONS.md` の「React Compiler」)。story とテストは対象にしない。
- 全部の story を `composeStories` で happy-dom の上に描き、想定外の失敗も `console.error` も出さないことを、テスト(`src/__tests__/stories.test.tsx`)で確かめる。ツールバーの値が html の `lang`・`data-theme` と部品の訳に届くことと、`viteFinal` が `cssTarget` を入れて head の script の plugin を外すことも、テストで確かめる。CI では Storybook を起動もビルドもしないので、壊れた story に気づけるのはこのテストだけ。手間は、story のファイルを足すたびに import を1行足すことで、足し忘れると、一覧と story のファイルを比べるテストで落ちる。happy-dom は配置を計算しないので、見た目(並び・中心・余白)は Storybook をブラウザで開いて測る(セルフレビューの観点)。
- 画面の story(`routes/` の下)は、管理画面の `src/testing/app-preview.tsx` で、作り物の server と作り物の認証器につないだ管理画面の全体を描く。テストと同じ作り物なので、ボタンを押せば、作り物の server の答えで画面が進む。server の状態は、story を開いたときに作る(`createRoutes`。Controls で変えても作り直さないので、`path` などは Controls から外す)。ログインと登録の story は、成功した後にパスキーの画面まで進めるよう、パスキーの作り物の server もつなぐ。ボタンを押してから出る状態(登録していないパスキーでのログイン・使えない登録用 URL など)は、story ごとに作り物の server と認証器の答えを決めておき、story を開いて押すと見られるようにする。play で押させると、Storybook が操作を React の `act` の中で流し、router の suspend とぶつかって、入力した名前が消えた画面に描き直された。そのため play は使わない。押した後の状態は、画面のテストが確かめている。
- 画面の story は訳を出すので、html の `lang` をツールバーの言語にする(`contentLang: null`)。
- 画像を出す画面の story は、共通の生成画像(管理画面の `sample-images/` の WebP)を、Storybook の静的なファイルとして `/media/samples/` で配る(`staticDirs`)。配信用の画像の URL は `/` で始まる path なので、見本の応答も同じ形にする。画像一覧・表紙・ビューア・画像追加は同じカタログの URL と実寸を使い、画面を移っても同じ画像を確認できる。画像一覧ではカタログのタグで画像を絞り込める。ビューアと画像追加では、同じ候補から未使用のタグも選べ、新しいタグの作成や画像への付け外しを試せる。本番のビルドには入らない。
- 消えた画像の所に出す専用の画像は、server が配信するファイルを `staticDirs` でそのまま指し、server と同じ path で配る。写しを置くと、絵を替えたときに食い違う。コードは import しないので、依存の向きは変わらない。
- カタログには横長・縦長を含む生成画像29枚と、使用中・未使用を含む24個のタグを用意する。通常の12枚は画像順・撮影情報・公開状態を保つ。60枚や96枚の一覧はこの12枚から始め、配信用の画像がある29枚を一巡してから繰り返す。タグで絞り込める画像一覧の見本には配信用の画像を持たない変換中・変換失敗の画像も含め、状態別の枚数を試せるようにする。
- ビューアの `WithTags` は、タグが5件付いた画像で候補を開いて始める。付け外し・検索と、次の画像に移ったときのタグの違いをその場で確かめられる。`TagCreateRetry` は新規作成の最初の1回だけ失敗し、同じ名前での再試行を試せる。画像追加はタグを付ける前の画像から始める。カタログの WebP を読み込んで作った File をドロップし、送信前のプレビューと送信後の画像を同じ絵柄で見比べられるようにする。
- タグを切り替えた直後の story は、最初の一覧を読み終えてから条件を切り替え、該当する API の応答だけを保留する。手元に条件に合う画像がある場合、該当画像がない場合、一致条件だけを変えて枚数を再利用する場合を、応答時間に左右されず見比べられる。
- telemetry は切る(`core.disableTelemetry`)。

## 割り切ったこと

- **画面の story の作り物の server の状態**:ログインと登録の story は、ログインの作り物とパスキーの作り物をつないだだけなので、ログインの状態とパスキーの一覧の状態が別々に動く(すべてのセッションからログアウトした後の再ログインや、登録した名前の一覧への反映が合わない)。story は画面を見るためのもので、流れのつながりは画面のテストが確かめる(Codex のレビューで見つかった)。
- **全部の story を描くテストが確かめないこと**:このテストでは、story が誤り(throw と `console.error`)を出さずに描けることと、表示された入力ガイドの末尾を確かめる。story が何も描かなくても、展示用の枠を数えて通り、一覧を読めない story は、知らせが出る前の、読み込み中の画面で通る。それぞれの状態は画面のテストが確かめ、部品の見た目は Storybook で見る。
- **server の中の SVG のファイルを `staticDirs` が指すこと**:消えた画像の所に出す SVG を、server の中の path で指しているので、server の側でファイルを動かすか名前を替えると、Storybook が起動しなくなる。起動のときに、見つからない path を出して止まるので、すぐ気づけて、直すのも1行で済む。製品と CI には響かない。写しを置けば避けられるが、絵を替えたときに、story だけが古い絵のままになる。
