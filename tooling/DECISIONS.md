# 決めたことと理由(tooling)

## lint の設定

設定はリポジトリ直下の `oxlint.config.ts`。型付きのルールは fixture では確かめられない(fixture は型を使わずに検査する)。

- 編集用 Dialog の左右の余白は、ヘッダー・本文・フッターとも `px-panel` にそろえる。`px-panel` は、部品の padding を指定する箇所でだけ使える。余白をスケールの値に限る決まりと、上下の margin の制限は変えない。縮小したタイトル用の `lg/2xl` はほかの文字の役割と同様、`packages/ui/src/typography/styles.ts` だけで許す。
- **設定を TypeScript で組み立てる**:設定は1つの JSON ではなく、`oxlint.config.ts` が `tooling/lint/config/` のモジュール(組み込みのルール・自作のルール・ワークスペースごとの `overrides`・server の `overrides`・API の制限の部品)を組み立てる。Oxlint の `overrides` は、同じルールを書くと前の options を丸ごと置き換えるので、場所ごとに少しずつ違う制限(Bun・Node・Drizzle・oRPC の builder の import の禁止など)を、JSON では毎回全部書き写していた。部品にすれば1か所から組み立てられ、写し間違いが起きない。管理画面の Tailwind CSS の class の検査も、場所ごとに違う制限を同じ部品から組み立てる(デザインシステムのレビューで決めた)。`defineConfig` の型で、Oxlint が型を持つ組み込みのルールの options は型検査に掛かる(JS のプラグインのルールの名前と options は、型が `unknown` なので掛からない)。
- 移したときに、組み立てた設定が、前の `.oxlintrc.json` と同じ値になることを確かめた(違いは、`$schema` を消したことと、下の `import/extensions` の `overrides` を足したことだけ)。
- 設定のファイルは、Oxlint が Node の `import()` で読む。Node は TypeScript を type stripping で読むだけで、拡張子の無い相対 import を解決しないので、設定のファイル(`oxlint.config.ts`・`oxlint.fixtures.config.ts`・`tooling/lint/config/`)の相対 import には `.ts` を付ける(fixture は `tooling/lint/fixtures/{valid,invalid}/tooling/lint/config/`)。`import/extensions` も、そこでだけ `.ts` を求める(`tooling/lint/**/*.mjs` に `.mjs` を求めるのと同じ理由)。`overrides` は options を丸ごと置き換えるので、`.json`・`.mjs` などの決まりも同じ部品から書き足す。TypeScript の設定のファイルを読むには、型消去を既定で使う Node が要る(README の「開発」。CI の runner には Node 24 が入っている)。
- fixture のテストは、Oxlint が設定を読めずに JSON の結果を出さなかったときに、Oxlint の出力をそのまま失敗の文言に入れる。Node が古いと、JSON を読めないという失敗だけが出て、原因が分からなかった。
- 1つのファイルのコードは400行までなので、ルールの一覧も、組み込みのプラグインのルール(`core-rules.ts`)と、自作と JS のプラグインのルール(`project-rules.ts`)に分ける。

- 複数行の `const` と `export const` は前後の文との境目を見つけにくいので、`stylistic/padding-line-between-statements` で前後に空行を求める。1行の宣言同士は続けて書ける。

- **自作のルール**(`tooling/lint/rules/`)
  - `no-standalone-comment`:単独の行のコメントとブロックコメントを禁止し、行末のコメントは40文字までにする。lint への指示(`oxlint-disable` など)と `@ts-expect-error` は除く。TSDoc は宣言・型のプロパティ・メンバーの直前にだけ書ける。分割の見出し(10本以上の `-` の罫線・見出しの行・罫線の3行)は、コードが200行を超えるファイルでだけ許し、400行を超えるファイルには1つ以上を求める。行数は、空行とコメントだけの行を除いて数える(`eslint/max-lines` の `skipBlankLines`・`skipComments` と同じ数え方)。見出しの行は、文字か数字を含み、lint への指示ではないものに限り、40文字までにする。必須の条件を満たすのは、後ろにコードが続く見出しだけ(ファイルの末尾に置いただけの見出しは数えない)。改行は LF・CRLF・CR・U+2028・U+2029 のどれでも1行と数える。TSDoc と宣言のあいだに見出しを挟むと、宣言の直前に無い TSDoc の診断を出す。
  - `tsdoc-role-only`:TSDoc の説明とタグを、それぞれ1行・1文・60文字までにし、条件・例・補足・理由の言い回しと、`@param`・`@returns`・`@deprecated` 以外のタグを禁止する。言い回しは正規表現で見る(「割り切ったこと」)。「起動時に組み立てる」のような定義まで止めていたので、「時に」「ときに」は条件の言い回しから外した。`test.if` のようなコードの名前で引っかからないよう、バッククォートで囲んだ部分は言い回しの検査から外す。
  - `no-markup-test`:テストで、test id による検索、DOM のたどり方(`querySelector` など)、クラス名や HTML の中身、スナップショットを禁止する。
  - `max-code-lines`・`file-length-limit`:ファイルのコードの行数(空行とコメントだけの行を除く)に上限を設ける。同じ実装を、400行(`max-code-lines`。ルールを外すファイルの一覧で外せる)と800行(`file-length-limit`。外せない)の2つの名前で使う。Oxlint の `eslint/max-lines` は、複数行のコメントや CR だけの改行で数え方が食い違ったので使わない。
  - `no-lint-suppression`:lint を抑制するコメント(`oxlint-disable`・`eslint-disable` と、その `-next-line`・`-line`)を、理由があっても止める(ユーザーが決めた)。抑制がコードに散らばると、ルールは守られないものになる。props の spread を止めるルールは、管理画面のすべての spread で抑制されていて、違反なしで通るコードが1件も無かった。lint に当たったら、設計を見直すか、ルールを目的どおりに直す。ユーザーと決めて特定のファイルでルールを外すときは、ルールを外すファイルの一覧(`tooling/lint/config/rule-exemptions.ts`)に、ルール・理由・ファイルを書く。設定は、この一覧から、ファイルごとにルールを外す `overrides` を作る。外せないルール(`file-length-limit`・`no-standalone-comment`・このルール自身)を一覧に書くと、`tooling/structure/` のテストで止まる。設定の `overrides` で、特定のファイルのルールを外す書き方は、この一覧のほかに置かない。一覧に移さないのは、ルールが見る範囲そのものを決める設定で、今までどおり、それぞれの `overrides` に書く(テストや story のように、ファイルの役割で緩める設定と、`no-catch-outside-entry` の入口のように、役割でルールの外に置くファイルの定義)。
  - `no-focused-test`:`test.only`・`describe.skip`・`test.todo`・`test.if` などを禁止する。
  - `no-cross-workspace-import`:相対パスと server・管理画面の `@/` が自分のワークスペース(`apps/<名前>`・`packages/<名前>`)の外を指す import と re-export を止める。Bun の isolated linker が依存を制限するのはパッケージ名での import なので、ファイルを直接指すパスはこのルールで検査する。
  - `require-sibling-test`:管理画面と ui の package の `src/` の `.ts` が関数(hook を含む)を export するなら、同じフォルダの `__tests__` にテストを求める。
    - `.tsx` の部品には求めない。出し分けのある部品すべてにテストを求めると、装飾の線を出すかどうかだけの部品のように、確かめるべき振る舞いの無いものにも、lint を通すためだけのテストを書くことになる。部品のテストを書くかは、確かめる振る舞いがあるかで決める(`apps/admin/AGENTS.md`)。
    - テストのファイルは、`.test.ts` と `.test.tsx` のどちらでも数える(テストの拡張子は、テストに JSX があるかで決まる)。テストのファイルは、中に `test(` か `it(` があるときだけ数える。lint を通すためだけの空のファイルやフォルダでは通らない。
    - Storybook のアプリ(`apps/storybook`)には掛けない。アプリのテストは `src/` から流す(`apps/storybook/bunfig.toml` の `root`)ので、`.storybook/__tests__` に置いても実行されない。`.storybook/` の `useHtmlPreferences` は、全部の story をレンダリングするテスト(`apps/storybook/src/__tests__/stories.test.tsx`)が、html の `lang` と `data-theme` で確かめる。
  - `require-jsx-in-tsx`:JSX の要素も fragment も含まない `.tsx` を止める。リポジトリの全体(テスト・story・`.storybook/`・fixture を含む)に掛ける。理由は `apps/admin/DECISIONS.md` の「`.ts` と `.tsx`」。
  - `no-react-in-logic`:管理画面と ui の package の `src/` の `.ts`(テストを含む)と、Storybook のアプリの `src/` の `.ts`(story とテスト)で、React(`react`・`react-dom` とそのサブパス)の値の import と re-export を、hook のファイルと context のファイルにだけ許す。
    - どちらのファイルかは、ファイルの名前と、export するものの形で決める(`apps/admin/DECISIONS.md` の「`.ts` と `.tsx`」)。hook の名前は、export する名前で見る(`export { a as useA }` も hook)。`export { … } from` で、ほかのモジュールから re-export する値は、関数かどうかを読めないので、関数と数える。import してから別の文で export する値は、関数と数えない(hook のファイルで React の関数を export し直すことは、わざとしない限り起きない)。`createContext` は、React から import した名前(別名を含む)と、React の default と namespace の import から呼んだものを数える。context のファイルは、`createContext` の結果を1つ以上 export する。
    - `no-restricted-imports` は、ファイルの名前や export の形を見られないので、自作のルールにした。`.storybook/` は `src/` の外で、Storybook の設定と枠を置く場所なので掛けない。
  - `admin-module-location`:管理画面の `features/`・`components/` と、ui の package(`packages/ui/src/`。テストを除く)で、hook を `hooks/` の外に、関数を export する `.ts` を `logic/` と `queries/` の外に置かせない。`features/` では、server の API を呼ぶ処理も `queries/` の外に置かせない。理由は `apps/admin/DECISIONS.md` の「hook・純粋な関数・server の API を呼ぶ処理の置き場所」。
    - hook は、export する名前が `use` で始まる関数と、分割代入で受けて export する `use` で始まる名前(TanStack Form の `createFormHook` の結果など。宣言に `export` を付けても、別の文の `export { … }` でも)で見る。ほかのファイルからの re-export は、hook を置いたファイルの側で見るので、見ない。
    - server の API を呼ぶかは、`api` という名前の変数・分割代入で `api` から受けた変数・`ApiClient` の型を付けた変数から、`admin`・`auth`・`deploy`・`public` を読む式と、それらを分割代入で取り出す書き方(`{ api: { admin } }` のような入れ子も)で見る。
    - 純粋な関数でも server の API を呼ぶ処理でもない `.ts`(ブラウザの API を呼ぶ、呼び出しのあいだ状態を持つ、渡された関数で外に書き込む、`crypto.randomUUID()` で値を作る、など)は、設定の `effectfulModules` にパスを書いて外す。パスは管理画面の `src/` から数え、ui の package は `ui/` を付けて数える(`ui/primitives/form-fields/focus-first-invalid-field.ts` など)。
    - フォルダの名前が置き場所の約束なので、名前を見るだけでよい。`no-restricted-imports` ではファイルの置き場所と export の形を照らし合わせられないので、自作のルールにした。
  - `test-location`:テストのファイルを `__tests__` の直下に置かせ、`__tests__` にはテストのファイルだけを置かせ、`__tests__` の中にフォルダを作らせない。テストがテストするコードと同じフォルダにあるかまでは見ない(API 越しのテストは、1つのファイルに対応しないため)。
  - `max-exported-functions`:コードの行数(空行とコメントだけの行を除く)が200行を超えるファイルは、export できる関数を2つまでにする(型は数えない)。200行以下なら、数は問わない(ユーザーが決めた。理由はリポジトリ直下の `DECISIONS.md` の「ファイルの長さ」)。境目の200行は、分割の見出しを使える行数と同じ値を、`tooling/lint/config/project-rules.ts` の1か所から渡す。数えるのは、arrow function・function 宣言・function 式だけで、呼び出しの結果(oRPC の procedure や、関数を返す関数の戻り値)は数えない。server の「1ファイルに、1つの procedure か1つの関数」のうち、この上限で抑えるのは関数の数だけで、procedure の数は抑えない。
  - `no-inline-parameter-type`:関数の引数に、インラインのオブジェクト型を書かせず、名前付きの型にさせる。
  - `no-catch-outside-entry`:try/catch の catch 節と、`.catch()` の呼び出しを禁止する(server だけ)。想定外の失敗は throw して入口でログにする約束で(HTTP の入口は 500 を返し、リクエストの外で流す処理は1件ごとの進捗に書く)、これまで lint で止めていなかったので、WebCrypto の鍵の読み込みの `.catch(() => undefined)` が約束をすり抜けていた。`finally` だけの try は、後始末のために許す。`.then(a, b)` の2つ目の引数は、`promise/prefer-catch` が `.catch()` に書き直させるので、ここで止まる。
    - 入口と dispatcher では、Oxlint の設定の `overrides` でこのルールを外す。入口に数えるのは、HTTP の入口(`src/app.ts`)、コマンドの入口(`src/main.ts`・`src/enroll.ts`・`src/db/migrate.ts`)、起動のときの環境変数の検証(`src/platform/startup/parse-database-url.ts`)、リクエストの外で写真を1枚ずつ取り込む処理(`src/features/dropbox/importing/run-dropbox-import.ts`)、リクエストの外で受け取った写真を変換する処理(`src/features/images/creating/run-pending-conversion.ts`)。環境変数の検証は、起動の入口で外からの値をデコードする場所なので入口に数える。`.env` のパスワードの `%` のような、人が普通にする書き間違いを、パスワードを出さない決まった文言で知らせるため、`decodeURIComponent` の失敗を受け止める。dispatcher(ビジネスイベントを配る場所)は、作るときに足す。Dropbox からの取り込みは、受けたリクエストの応答を待たずに server のプロセスで進むので、1枚の想定外の失敗を受け止めてログに書き、次の写真へ進む場所が要る。HTTP の入口と同じ役割なので、入口に数える。
    - テストのファイルと、テストの部品(`src/test-client/`・`src/platform/test-database/`)でも外す。テストは失敗を値として受け取って確かめるので、握りつぶしではない。本番のコードは、この2つのフォルダを import できない(`tooling/structure/` のテストが止める)。import できると、`catchErrorCode` のような部品を通して、このルールをすり抜けられる。
  - `styling-boundary`:管理画面の見た目の境界を守る(デザインシステムの判断は `packages/ui/DECISIONS.md`)。
    - 画面のコード(`ui/` の外)では、`style` と、class の検査(eslint-plugin-better-tailwindcss)が中身を読めない `className`(と `…ClassName`)を止める。検査は、属性の式の中の文字列(条件の枝とテンプレートリテラルの中を含む)を読むが、変数・関数の中・spread は読まないため。文字列のリテラルと、それをその場の条件(`? :`・`&&`・`||`・`??`)やテンプレートリテラルで選ぶ式は通す(ユーザーが決めた)。テンプレートリテラルは、補間の前後を空白か文字列の端に限る。`` `${…}/50` `` のように補間につなげて作る class は、検査が枝の文字列を単独で読むので、できあがる class(面の色の不透明度など)を見落とす。
    - 管理画面の `features/*`・`components/*` の `ui/` の外(`unstyled`)では、`className`・`…ClassName`・`style` を値にかかわらず止める(`apps/admin/DECISIONS.md` の「ui/ と業務部品」)。
    - `ui/` の中では、`className` を、リテラル・文字列の配列・受け取った `className` の転送・同じファイルの `const` で名前が `…ClassName(s)` の変数(文字列・文字列の配列・下に挙げる呼び出しの結果と、文字列の一覧をキーで参照する式 `xClassNames[key]`)・`merge` と `tv` で作った関数とその slots の呼び出し・呼び出しを返す関数(React Aria Components の render props)と、それらをその場の条件やテンプレートリテラルで選ぶ式に限る。`merge` の引数と、`tv` で作った関数と slots に渡す `class`・`className` の option も、同じ形に限る(ユーザーが決めた)。option は、その場に書いたオブジェクトに限る(検査は、呼び出しに直に書いたオブジェクトだけを読み、変数の先は読まない)。同じ class を何か所かで使うときは、呼び出しの結果を `const` に入れる。検査は、呼び出しを書いた所で class を読むので、結果を変数に入れても抜けない。`const` は、使う所より前で宣言したものだけをたどる。宣言どうしが循環参照しているときに、lint が無限ループするのを防ぐため。
    - `merge` と `tv` は、`@analemma/ui` から元の名前のまま import したもの(import の先が `packages/ui/src/` の `tv.ts`・`merge.ts`)だけを扱う。名前だけで判定すると、ほかの関数を `merge` や `tv` という名前で import・定義するだけで、検査をすり抜けられる。関数の呼び出しを何でも通すと、`merge(...)` で包むだけで、検査が読めない値を渡せた(名前が合わず、検査が中身を読んでいなかった一覧が `merge` に渡されていた)。検査が読むのは、`merge` の引数・`tv` の設定・呼び出しに渡す `class`・`className` の option・名前が `…ClassName(s)` の変数の中身で、ほかの関数の戻り値やほかの変数は読まない。`tv` で作った関数と slots は、ほかのファイルから import したもの(re-export を含む)も、定義のファイルを読んで確かめる(たどるのは `@analemma/ui/` と相対の import だけ)。import した slots は、作るときに `class`・`className` を足していないものだけを通す(足した値を、定義のファイルの外から確かめない)。
    - 名前が `className` だけの `const` は、受け取った `className` と紛れるので通さない。管理画面の `ui/` では、`style` にその場で書いたオブジェクトだけを許して、キーを `--` で始まる CSS 変数に限る。
    - `packages/ui`(`design-system`)では `style` を止めない(ユーザーが決めた)。ライブラリが `style` に直に書く値は、`style` でしか上書きできないため。
    - どこでも、中身を検査できない JSX の props の spread を止める(spread で渡した `className` や `style` は検査が見ない)。止めるのは、受け取った props やその残り(`{...props}`・`{...rest}`)、ほかのファイルの値、書き換えられる変数。通すのは、キーを読めて `className`・`style`・`…ClassName` を含まない、その場か同じファイルの `const` に書いたオブジェクト(条件で空のオブジェクトと出し分ける形と、`as const`・`satisfies` を付けたものを含む)と、見た目の props を返さないと確かめた React Aria の hook の戻り値を分割代入した値(ルールの中の一覧に挙げる。今は `useDrop` の `dropProps`)。React Aria の hook には `style` を返すもの(`useOverlayPosition` など)があるので、import 元だけでは通さない。`const` の値は、spread のほかに使っていないものだけを通す(プロパティの書き換えや、ほかの関数に渡す形があると、中身を読み切れない)。`exactOptionalPropertyTypes` の下では、未指定の props を React Aria Components に `undefined` で渡せないので、条件で省くオブジェクトの spread が要る。spread をすべて止めると、この形を書くたびに抑制が要った。
  - `max-classes-per-string`:`ui/`・`features/*/ui/`・`components/*/ui/` で、class を書く文字列(JSX の `className` と `…ClassName` の属性、`tv`・`merge` の呼び出しの中、`class`・`className` のプロパティ、名前が `ClassName(s)` で終わる変数)の1つに、9個以上の class を書くと止める(上限はユーザーが決めた8個)。理由は `packages/ui/DECISIONS.md` の「検査」。空白で区切って数える。テンプレートリテラルでは、補間を空文字としても9個以上になる場合に止め、補間の中の文字列も1つずつ数える。class を選ぶ条件の比較文字列は数えない。eslint-plugin-better-tailwindcss の `enforce-consistent-line-wrapping` は、行の幅で折り返させるルールで、整形と食い違うので使わない(下の「管理画面の Tailwind CSS の class の検査」)。class の数で区切れば、整形とぶつからない。JSX の `className` の文字列は、意味のまとまりごとの文字列に分け、部品の `className` には配列で、要素の `className` には `merge` に引数で渡すよう文言で伝える。
  - `require-multiple-children`:子が1つだけの `VStack`・`HStack`・`Grid`・`ZStack` と、子が無いか1つだけの native の要素に書いた `grid` の class を止める。理由は `packages/ui/DECISIONS.md` の「検査」。
    - 子の数は、JSX から分かるときだけ数える。`{children}` や条件の式があれば、数が分からないので止めない。native の要素の `grid` は子が無くても止める。中身を別の仕組み(エディタなど)が後から入れる要素で、高さを広げるために `grid` を使うのが、止めたい書き方だから。
    - `grid` の class は、`className` の中で class になる文字列(リテラル・配列・テンプレートリテラル・条件の枝・`merge` の引数)からだけ探す。条件で比べる文字列まで見ると、`view === "grid"` のような式で、関係の無い要素に診断が出る。
  - `no-dynamic-import`:`import()` による動的な import を禁止する。境界を守る `no-restricted-imports` は動的な import を見ないので、`import()` なら Drizzle や Bun の API を、決めた場所の外から読めてしまう。今のコードでは、client の CLI の入口(`packages/client/src/cli/main.ts`)だけを、ルールを外すファイルの一覧で外している(利用者の定義のファイルは、実行するときにしかパスが分からない)。
  - `no-effect-outside-allowed-hook`:React の `useEffect`・`useLayoutEffect`・`useInsertionEffect` を、一覧に載せた hook の直下でだけ呼べるようにする。React の外と同期する処理の目的を hook の名前で示し、effect が必要な場所を一覧で把握するため。React からの import を参照する呼び出しを見て、直接囲む関数の名前を `allowedHooks` と照らし合わせる。管理画面・ui の package・Storybook のアプリの全体(テスト・story・`.storybook/` を含む)に掛ける設定と hook の一覧は、管理画面の層の境界と同じ `tooling/lint/config/admin-overrides.ts` に置く。effect を使う判断は `apps/admin/DECISIONS.md` の「React の effect」に書く。
  - `no-hardcoded-href`:管理画面(`apps/admin/src/**/*.tsx`、テストと `testing/` を除く)で、`href="/..."` やテンプレートリテラルで `/` から始まるパス文字列を直書きするのを止める。管理画面内の行き先は `RouteLink` か `router.buildLocation(…).href` で型付きに組み立てるため。外部 URL や `#` で始まるフラグメント、変数渡しは通す。
  - `one-procedure-per-file`:server の feature(`apps/server/src/features/**/*.ts`、テストを除く)で、`@/procedures` 起点の `.handler(...)` が1ファイルに2つ以上あるときに診断を出す。`max-exported-functions` は呼び出しの結果を数えないため、1ファイル1 procedure の約束をこのルールで強制する。
- **管理画面の層の境界**(`tooling/lint/config/admin-overrides.ts`):`ui/` の外では、React Aria Components とその下の層・lucide-react・`diff`・`tailwind-variants` を、サブパスを含めて import させない。Dexie は、`src/local-store/` の外で、サブパスを含めて import させない(理由は `apps/admin/DECISIONS.md` の「ブラウザの中の保存先」)。`ui/` の中は、場所ごとの許可リストで書く(下の「`ui/` の import」。React Aria Components は `ui/primitives/`、lucide-react は `Icon` の部品、`tailwind-variants/config` は `ui/tv.ts` だけ)。`ui/layout/` から primitives と patterns へ、`ui/primitives/` から patterns への import も止める。理由は `packages/ui/DECISIONS.md` の「部品の層」。場所ごとに `no-restricted-imports` の options が違うので、Bun・Node・React の制限と同じ部品から、場所ごとに組み立てる。
- **管理画面の Tailwind CSS の class の検査**(eslint-plugin-better-tailwindcss を、Oxlint の JS のプラグインで動かす。設定は `tooling/lint/config/admin-classes.ts`、読む CSS と class の場所は `class-settings.ts`)
  - 線の class は、書き間違えると見た目が崩れるものだけを止め、診断の文言に代わりに使う class を書く。`border` と `divide` は、画像ビューアの中だけで止める。JSX の入れ子を見ないと分からない「`Overlay` の直下の `Separator`」は、自作のルール `no-separator-in-overlay` で止める。CSS に直接書いた宣言や `@apply` は、ui の package のテスト(`packages/ui/__tests__/border-styles.test.ts`)で PostCSS の構文木から検査し、縁の utility の宣言は、決めた色と幅だけを通す。何を止めるかの基準は `packages/ui/DECISIONS.md` の「枠と面の境界」にある。
  - 管理画面・ui の package・Storybook のアプリの `src/` にだけプラグインを読み込む(`overrides` の `jsPlugins`)。server などのファイルで、Tailwind CSS の設定を読む時間を使わない。プラグインの設定(`settings`)は `overrides` に書けないため設定の最上位に置き、`cwd` を `apps/admin`、`entryPoint` を管理画面の `src/app/app.css`(内部で `@analemma/ui/app.css` と管理画面固有の `animation.css` を読む)にする。ui の package だけは、CSS の設定を読むルールの options で、自分の `src/app.css` を読ませる。管理画面の CSS で検査すると、`aspect-3/2` を管理画面固有の `aspect-image` に直すよう求め、その `aspect-image` は ui の package では止まるので、3:2 を書けなかった。Storybook のアプリの story は管理画面の設定で検査し、`packages/ui/src/**` への管理画面固有のブレークポイント(`sm:`)・container query(`@*:`)・utility/animation(`ADMIN_ONLY_CLASSES`)の逆流は `no-restricted-classes` と同期テスト(`tooling/lint/__tests__/screen-styles.test.ts`)で止める。
  - 使うルールは、存在しない class・禁止した class・競合する class・重複した class・非推奨の class・余分な空白・class の正規形(`enforce-canonical-classes`)・class の順序を調べるもの。行の折り返しは整形と食い違うので使わない。
  - 止める class は、場所ごとに違う(画面のコード、`ui/`・`features/*/ui/`・`components/*/ui/`、`border` を書けない画像ビューア、文字の役割を決める `packages/ui/src/typography/styles.ts`)。`overrides` は同じルールの options を丸ごと置き換えるので、止める形を部品にして、場所ごとの一覧を組み立てる(「設定を TypeScript で組み立てる」)。何を止めるかと理由は `packages/ui/DECISIONS.md` にある。
  - selectors は、プラグインの既定から、class と関係の無い変数の名前(`style`・`styles`・`classes`)を除き、名前が `ClassName` で終わる属性と変数(`contentClassName` など)と、`ui/tv.ts` の `merge` の呼び出しを足す。既定のままだと、`Intl.NumberFormat` に渡す `const style = "currency"` まで class として止めた。
  - 名前が `ClassName(s)` で終わる変数は、文字列のオブジェクトの値も読む(`xClassNames[key]` で参照する一覧)。どの呼び出しでも、渡したオブジェクトの `class`・`className` のプロパティ(配列の要素を含む)の値を読む(`tv` で作った関数と slots に渡す option)。どちらも、`project/styling-boundary` が通す形を、検査が読むようにするため。
  - プラグイン(4.11.0)に、Bun のパッチを当てる(リポジトリ直下の `patches/`)。プラグインは、オブジェクトのプロパティの位置を名前の列(`variants.size` など)で表し、selector の `path` と比べる。計算する名前のキーのうち、テンプレートリテラル(``[`${key}`]``)では名前の列が空になり、空の列は、どの `path` にも当たるとみなす。上の、どの呼び出しでも `class`・`className` のプロパティを読む selector では、テストのデータの文言まで class として止めた。パッチは、空の列を、`path` のある selector には当たらないとみなす。プラグインを上げるときは、パッチを作り直す(パッチを当てたバージョンと lockfile がずれると、`tooling/dependencies/` のテストが止まる)。
  - theme.css のどの色にも、使ってよい utility を決めてあることと、文字の役割に使う組が theme.css のスケールの名前であることを、テスト(`tooling/lint/__tests__/styles.test.ts`)で確かめる。色を足したときに、決まりを書き忘れると落ちる。
  - Storybook のアプリの story は、ui の package(`packages/ui`)の部品の story でも、画面のコードと同じ決まりで検査する。ui の package の決まりは部品を作るためのもので、story は部品を組んで見せるだけなので、色や class を選ばせない。story で決まりから外れたくなったら、部品を足すことになる。
  - パネルの両端の余白とスクロール領域の CSS 変数の用途は、`packages/ui/DECISIONS.md` の「検査」に従う。
  - 余白の検査では、`gap-x`・`gap-y` もそれぞれ1つの utility として値を読む。`gap` の後をすべて値にすると、許可している `gap-x-3` でも `x-3` がスケールに無いとして止まる。色の検査では `whitespace-*` を除く。これは空白をどう表示するかの class で、`whitespace-pre-line` の `line` は色の名前を指していない。
  - 色の見本(`ui/specimens/color-specimen.tsx`)だけ、色ごとに使える utility の決まりを外す。色の見本は、どの色も `bg-` で塗って並べる必要がある(`focus` や `line` は、ふだん `bg-` に使えない)。ほかの決まり(任意の値・不透明度・文字の役割など)は外さない。
  - story の import の決まりは、置いた層(primitives・layout)の決まりでなく、画面のコードと同じにする(React Aria Components を直に使えず、ほかの層の部品は使える)。story は部品をレンダリングするだけなので、Storybook のアプリには `require-sibling-test` を掛けない(全部の story をレンダリングするテストがある)。
- **Storybook の設定のファイル**(`apps/storybook/.storybook/`):`main.ts` は Storybook が Node で読むので、相対 import に `.ts` を付ける(oxlint の設定と同じく、`import/extensions` を変える)。`.storybook/` の中は、型付きの lint が tsconfig の `noPropertyAccessFromIndexSignature` を読まないように振る舞う(`dataset["x"]` を `dot-notation` が止め、`dataset.x` を tsc が止める。`no-floating-promises` などのほかの型付きのルールは効く)。TypeScript の方を取り、ぶつかる `use-html-preferences.ts` だけ `dot-notation` を外す。`setAttribute("data-theme", …)` で書くと、こんどは `unicorn/prefer-dom-node-dataset` が止める。tsrs の振る舞いなので、tsrs を上げたら、外したままでよいかを見直す。
- **TSDoc のタグの検査**(eslint-plugin-jsdoc):`@param` の名前が引数と合うこと(`check-param-names`)、1つでも書いたら全部の引数に書くこと(`require-param`)、何も返さない関数に `@returns` を書かないこと(`require-returns-check`)、タグに型を書かないこと(`no-types`。型は TypeScript が持つ)。
- **使える API の制限**
  - `node:*` と Bun 専用のモジュールは、contract・client・管理画面・ui の package・Storybook のアプリの `src/` で import できない。Node と Bun のグローバルも、server と tooling だけで有効にする。目的は、ブラウザ(や Node でないところ)でも動かすコードに、Node や Bun でしか動かない API を入れさせないこと。`node:fs/promises` のようなサブパスも止める(`node:*` だけではサブパスが pattern をすり抜けた。本番のコードでは、管理画面と ui の package も contract と client の SDK も、Node の型を持たない tsconfig で tsc が止める)。
  - 管理画面・ui の package・Storybook のアプリのテスト(`src/**/__tests__/`)では、Node と Bun の import とグローバルを許す。テストは Bun で動くので、上の目的に当たらない(theme.css を読むテストなど)。
  - 管理画面・ui の package・Storybook のアプリの `src/` の `.ts` で React の値を import できるのは、hook のファイルと context のファイルだけ(`no-react-in-logic`)。こうすると、ロジックを React なしでテストできる。拡張子は JSX の有無で決めるので(`require-jsx-in-tsx`)、JSX を書かない hook や context も `.ts` に置く。
  - `console`(ログは context で渡す logger を使う)、`process.env`(環境変数は起動時に検証する1か所だけで読む)、引数のプロパティの書き換えを禁止する。
- **足したルール**:`no-unnecessary-condition`(要らない `?.` や条件)、`no-abusive-eslint-disable`(ルールを指定しない抑制)、React の `only-export-components`・`no-danger`・`button-has-type`。
- **非推奨の API**(`typescript/no-deprecated`。ユーザーが決めた):型の宣言に `@deprecated` が付いた API を使うと、診断を出す。zod 3 の古い書き方(`z.nativeEnum()`・`z.string().email()`・`.merge()` など)を止めるため。型情報で見分けるので、別のファイルから import したスキーマにも、ほかのライブラリにも効く。ライブラリを上げて新しく `@deprecated` が付いた API は、上げる PR で書き換える。zod が非推奨にしていない `.strict()` は止めない。fixture は型情報なしで lint するので、このルールの fixture は置いていない。
- **`autoFocus`**:`jsx-a11y/no-autofocus` は、`input` のような DOM の要素だけを止め、部品に渡す `autoFocus` は許す(`ignoreNonDOM`。ユーザーが決めた)。Dialog を開いたら最初の欄から打てるようにするのに、React Aria Components の `autoFocus` を使うため。使うのは Dialog の中の最初の欄に限る。画面を開いた直後に focus を奪う使い方はしない。
- **`ul` の `role="list"`**:`jsx-a11y/no-redundant-roles` は、`ul` に書いた `role="list"` だけを許す。WebKit は、マーカーを消した `ul` を list として読み上げないので、`role` を書いて戻す。
- **React の書き方をそろえるルール**(ユーザーが決めた。厳しめに):`restriction` と `style` の category は有効にしていないので、React のルールを名前で足す。
  - 書き方:`function-component-definition`(arrow function)・`prefer-function-component`(class で書かない)・`jsx-boolean-value`・`jsx-curly-brace-presence`・`jsx-fragments`・`jsx-pascal-case`・`self-closing-comp`・`jsx-filename-extension`(`.tsx` だけ)。
  - 誤りを防ぐ:`no-unknown-property`・`no-clone-element`・`no-react-children`(`Children` と `cloneElement` は、子の形に頼る壊れやすい部品を作る)。
  - 深さ:`jsx-max-depth` は、場所で3段に分ける(ユーザーが決めた)。共通の部品(`ui/`。story・テスト・`testing/` も)は 6、feature や `components/` の見た目を組む部品(`features/*/ui/`・`components/*/ui/`)は 5、部品を組むだけの場所(それ以外の `src/`。ほかの `features/`・`components/`・`routes/`・`app/`)は 4。`ui/` を 6 のままにするのは、React Aria の入れ子(`DialogTrigger`・`ModalOverlay`・`Modal`・`Dialog` など)だけで4段を使い、5 にすると、数え方に合わせるだけの分割が増えるため。部品を組む場所で深くなるのは、画面のファイルに行やフォームをべた書きしているときで、名前の付いた部品に分ける合図になる。JSX を変数に移して数え方だけを減らさない。
  - 文言:`jsx-no-literals` を管理画面と ui の package の `.tsx` に掛け、訳を通さない文言を JSX に直接書けなくする。JSX の子と、文言を受け取る属性(`aria-label`・`alt`・`title`・`label`・`placeholder` など。`TRANSLATED_ATTRIBUTES`)を見る。空の `alt` は通す。story・テスト・`src/testing/` では外す。
  - React Compiler の診断:`invariant`・`syntax`・`todo`・`unsupported-syntax`・`rule-suppression`。コンパイラが扱えない書き方を止める。
  - 足さなかったもの:`react-perf` の4つ(JSX の props に、その場で作った関数・オブジェクト・配列・JSX を渡さない)は、React Compiler が memo 化するので要らない(`apps/admin/DECISIONS.md` の「React Compiler」)。`hook-use-state` は、setter を使わない `const [store] = useState(create)`(1回だけ作る値)も止めるので足さない。`jsx-handler-names` は、handler の名前を `handle…` に限り、hook が返す操作の名前(`retry`・`finish`)と合わない。`jsx-props-no-spreading` と `forbid-*` は、`project/styling-boundary` が同じことをより狭く止めている。class の中身のルール(`no-set-state` など)は、class を書けないので要らない。
  - fixture で確かめるのは、書き方・誤り・深さ・文言の11個。React Compiler の診断と、`jsx-pascal-case`・`jsx-filename-extension` は fixture を置いていない。
- **1ファイルに component を1つ**(`react/no-multi-comp`。ユーザーが決めた):`restriction` の category は有効にしていないので、名前を書いて足す。export しない補助の component も数える。`max-exported-functions` は、コードが200行以下のファイルを数えないので、`.tsx` に component を幾つでも並べられた。管理画面と ui の package の `src/` と、Storybook のアプリの `.storybook/` に掛ける。story とテストは、表示や検証のためのラッパーの component を同じファイルに書くので外す。テストの補助(`src/testing/`)も外す。渡された client や router を閉じ込めたラッパーを作る関数を、1つのファイルに並べるため。
- **`ui/` の import**(ユーザーが決めた):`ui/` の製品のコードで import できるものを、許可リストで書く。`react`・`react-dom` と、`ui/` の中のモジュール(`@analemma/ui/` か `./` で書く)だけを通し、場所ごとに、その場所のライブラリを足す(`ui/primitives/` は `react-aria-components`・`react-aria`・`@internationalized/date`、`Icon` の部品は、それに加えて `lucide-react`、`ui/tv.ts` は `tailwind-variants/config`、`ui/patterns/diff/logic/` は `diff`)。
  - 禁止の一覧(管理画面の `features/`・`api/`・`routes/` などのフォルダと、contract・oRPC・TanStack のライブラリを挙げる)では、挙げ忘れたフォルダ(`@/i18n`)や、新しく入れたライブラリが通る。デザインシステムが、対応する言語の一覧・router・API の型・訳を知っていた。
  - `../` で始まる相対パスは通さない。パスの形だけでは、`ui/` の外へ出るかを見分けられない。親のフォルダのモジュールは `@analemma/ui/` で書く。
  - features の import と同じ、`eslint/no-restricted-imports` の否定の pattern で書く(下の「管理画面の feature の import」)。Oxlint は、否定の pattern で通した import を、同じ設定のほかの pattern でも止めない。層の向き(`@analemma/ui/patterns` など)は、同じ pattern の、否定の後ろに書いて止め直す。
  - 後の `overrides` がルールごと置き換えるので、`ui/` の全体・`primitives/`・`Icon` の部品・`layout/`・`tv.ts` のそれぞれに、同じ部品から組み立てた設定を書く。Storybook のアプリの story は画面のコードと同じ決まり、テストは管理画面のテストの決まりのまま(どちらも、この許可リストを掛けない)。
- **JSX の中にロジックを書かない**(`project/no-jsx-logic`。ユーザーが決めた):管理画面と ui の package の `src/` の `.tsx`(テスト・`src/testing/` を除く)で、JSX の式の中の、(1) 演算子(`&&`・`||`・`??`・比較・`!`。算術の演算子は数えない)が2つ以上ある出し分けの条件、(2) 出し分けの入れ子(JSX の要素をまたいでも数える)、(3) 3文以上の関数を止める。
  - 出し分けに数えるのは、三項と、右辺に JSX を書いた `&&`・`||`・`??` と、JSX の子や三項の枝に直に書いた `&&`(文字列や、名前を付けた値を出すもの)。属性に渡す真偽の式(`isDisabled={a && b}`)と、既定値の `??`・`||` は数えない。props の spread に書いた式も、JSX の式として見る。関数の文は、`if`・`switch`・ループ・`try` の中の文も数える(中の関数の文は数えない)。
  - 条件が JSX に埋まると、どの場合に何を表示するかを読み取りにくく、テストもできない。込み入った条件は、名前を付けた値か `logic/` の純粋な関数にし、長い処理は、名前を付けた関数か hook にする。
  - lint が止めるのは、JSX の中に書くことまで。条件を部品の本体に移しただけでも通るので、純粋な関数に切り出してテストを書くかは、セルフレビューで見る(`apps/admin/AGENTS.md`)。出し分けの数そのものには上限を置かない(JSX の深さの上限が、部品を分けさせる)。
- **`typescript/return-await`**(`in-try-catch`):`try`・`finally` の中と `await using` の後で、`await` を省いた `return` に診断を出す。省くと、返した処理が終わる前に後始末が走り、使っている最中の接続が閉じる。PostgreSQL の用意で、実際にこの誤りがあった。型は同じ `Promise` なので型検査では止まらない。ほかの場所の `return` には診断を出さない。テストでも外さない(テストで出るのも同じ誤り)。型付きのルールなので fixture では確かめられない。
- **変えた設定**
  - `no-underscore-dangle`:`_tag` だけ許す。想定内の失敗を `_tag` 付きの判別共用体で表すため。
  - `switch-exhaustiveness-check`:網羅している switch に `default` を書けないようにし、判別共用体でない値の switch には `default` を求める。`default` があると、`_tag` の値を足したときに扱い忘れが見つからない。
  - `require-unicode-regexp`:正規表現に `v` フラグを求める。和文を扱うので、サロゲートペアや Unicode のプロパティを正しく扱える必要がある。
  - `no-await-in-loop`:有効にする。ループの中の直列の I/O(N+1)を見つける。
  - `consistent-type-assertions`:オブジェクトリテラルへの `as` を禁止する。`as` を付けると余剰プロパティのチェックが効かなくなり、キーの綴り間違いを見逃す。`satisfies` か型の注釈を使う。
  - `no-warning-comments`:探す語を `FIXME`・`XXX` だけにし、`TODO` は書けるようにする(ユーザーが決めた)。tsrs の不具合で手で書いた型のように、直す条件がはっきりした「後で戻すこと」を、その場に残すため。直すべき誤りを示すコメント(`FIXME`・`XXX`)は残させない。
  - `no-unused-vars`:`await using` で宣言した変数は、使っていなくても診断を出さない(`ignoreUsingDeclarations`)。後始末のためだけの変数は、宣言すること自体に意味がある。`_` を付けて回避すると、今度は `no-underscore-dangle` に引っかかった。
- **テストでも緩めないルール**
  - `no-unsafe-*`:bun-types は、非対称の matcher(`expect.any()`・`expect.stringContaining()` など)の型 `AsymmetricMatcher` を、型の食い違いを起こさないために、わざと `any` の別名にしている。テストで使うと `no-unsafe-*` に掛かるので、非対称の matcher は使わず、`toMatchObject` や具体的な値で確かめる。
  - `await-thenable`:Bun 1.4 の `expect(…).rejects`・`resolves` は、Promise が settled になるまでその場で待つ(50ms 後に失敗する Promise でも、`await` なしで正しく確かめた)。bun-types が戻り値を `void` と型付けしているのは、この動きに合っている。`await` を付けずに書けば、このルールにも掛からない。
- **テストで緩めるルール**:テストは、ユーザーの判断で製品のコードより lint を緩めてよい。テストの書き方とぶつかる一般のルールは、テストのファイルの `overrides` で外し、テストを曲げない。テストのためのルール(`no-focused-test`・`no-markup-test`・`test-location`)と、一覧でも外せないルールは緩めない。
  - `no-non-null-assertion`:テストでは、あると分かっている値を読む場面が多い。無ければテストが落ちるので、それで足りる。
  - `no-await-in-loop`:テストでは、順に待つこと自体を確かめたい場面がある。
  - `consistent-type-assertions`:プロパティの一部だけを持つ fake を `as` で作れるようにする。
  - `unicorn/prefer-type-error`:テストの中で throw する値の型は、テストの都合で決める。
  - `max-params`・`no-inline-parameter-type`・`jsdoc-type/require-jsdoc`:テストの補助の関数と型は、そのファイルの中でしか使わない。引数が3つになるたびに名前付きの型を作り、プロパティごとに説明を書くと、確かめたいことより準備の行が増える。行数の上限(400行)は、エージェントが長いファイルを読み落とすのはテストでも同じなので、緩めない。
- **自作のルールのファイル(`tooling/lint/**/*.mjs`)で変えるルール**
  - `import/extensions`:`.mjs` の拡張子を付ける。Node の ES モジュールは、相対 import に拡張子が無いと読み込めない。全体に掛けると、`.mjs` で配布されているパッケージ(oRPC など)の import にまで拡張子を求められたので、範囲を絞った。
  - `typescript/no-unsafe-*` と `strict-boolean-expressions` を外す。Oxlint は JS プラグインへ型の無い構文木を渡すので、型付きのルールを適用しても意味が無い。
- **server の境界**(`apps/server/src/` に `no-restricted-imports`・`no-restricted-globals`・`no-restricted-properties` を掛ける。上書きの設定は、後に書いたものが勝つ)
  - Drizzle と DB のドライバを値として import できるのは、`*.query.ts`・`src/db/`・`src/platform/` だけ。`src/features/` の外では、型だけの import も許す。feature には下の制限を掛ける。
  - Bun 専用の API(`Bun` と `HTMLRewriter` のグローバル、`globalThis.Bun`、`bun` と `bun:*` のモジュール、`hono/bun`)を使えるのは、`src/platform/` と `src/main.ts` だけ。`bun:test` はテストに使う。feature ではテストのファイルだけに許す。
  - 素の oRPC の builder(`implement`・`os`・`Builder`)を値として使えるのは、`src/procedures.ts` と `src/router.ts` だけ。feature の外では型だけの import も許す。
  - contract・client・管理画面・ui の package にも、同じ形で Bun の API と `node:*` の禁止を掛ける。
  - ただし、client の CLI(`packages/client/src/cli/`)は Node で動かすコマンドなので、`node:*` の import と Node のグローバルを許す(Bun の API は禁じたまま)。`process.env` は、CLI の入口の `main.ts` でだけ読める。CLI では `node:process` の import を禁じ、グローバルの `process` を使わせる(下の `node/no-process-env` の穴をふさぐため。Codex のレビューで挙がった)。fixture は `packages/client/src/` の下に置く。
  - `node/no-process-env` は、グローバルの `process` の `env` だけを見る。`import process from "node:process"` で読み込んだ `process` の `env` には診断を出さない(fixture を書いていて分かった)。今は server と CLI のどちらも、そう書いていない。
- **TypeScript の検査と lint のルールがぶつかったら、TypeScript の方を取る**(ユーザーが決めた):型の正しさを決めるのは `tsc` で、lint のルールは、書いている途中で誤りに気づくための早期のフィードバック。lint に合わせると、型の検査が既に保証していることのために、余計な `return` や `default` やキャストを書かされ、かえって型の検査を弱める。
- **tsrs の不具合**:tsrs は、tsc が Bun の型から読める WebCrypto の型の名前(`JsonWebKey` など)を解決できず、error 型として `no-unsafe-*` の診断を出す。TypeScript の検査とルールのぶつかりではなく、tsrs の不具合なので、ルールは外さない。使うプロパティだけの型を手で書き、tsrs が読めるようになったら標準の型に戻す(`src/features/auth/DECISIONS.md`)。
- **外したルール**
  - `typescript/consistent-return`:網羅した switch で値を返す関数に、末尾の `return` を求める。`switch-exhaustiveness-check` は網羅した switch に `default` を書かせないので、両方を満たすには、switch をやめて関数の表で書くしかなかった(パスキーの認証で実際に起きた)。返し忘れは、tsc の `noImplicitReturns` と戻り値の型が、網羅した switch を分かったうえで止める。型付きのルールなので fixture では確かめられない。網羅した switch で値を返す関数に、外す前は診断が出て、外した後は出ないことと、返し忘れを tsc が止めることを、一時的なファイルで確かめた。
  - `unicorn/no-useless-undefined`:TypeScript では、`Promise<Session | undefined>` のように `undefined` を明示しないと型が合わない場面がある。server の骨組みを作るときに、正しいコードが書けなくなった。
  - `typescript/promise-function-async`:一度足したが外した。`require-await` と組み合わさると、すぐに値を返す Promise(`() => Promise.resolve(undefined)`)をどう書いても、どちらかのルールに引っかかった。
  - `oxc/no-map-spread`:`map` の中の `{ ...line, position }` を止める。代わりに勧める `Object.assign(line, { position })` は、元の値を書き換え、`readonly` のプロパティでも型検査を通る。配列の要素の数が少ない管理画面と server では、spread を避けて得る速さより、書き換えの誤りの方が害が大きい。
  - `eslint/no-inline-comments`:行末の短いコメントを許す方針と正面から食い違う。コメントは `no-standalone-comment` で扱う。
  - 同じ中身のルールが2系統あるものは、型付きの方か片方だけを残す(`require-await`・`prefer-promise-reject-errors`・`no-implied-eval`・`prefer-includes`・`prefer-string-starts-ends-with`・`no-lonely-if`・`no-negated-condition`)。1つの違反が2回報告されるのを防ぐ。
- **import の並び**:oxfmt の `sortImports` に任せ、eslint-plugin-perfectionist は外した。並びは整形の仕事で、保存のたびに直る。`{ }` の中の並びは見た目だけなので揃えない。
- **ファイル名**:`unicorn/filename-case` で kebab-case を求める。
- **fixture のテスト**:`tooling/lint/__tests__/` に、ルールの分類ごとのテストのファイルを置く。lint の実行と結果の読み取りは `tooling/lint/fixture-lint.ts` にまとめる。正常系は、診断が0件であることに加えて、fixture を全部 lint したことも確かめる。分割の見出しのように、同じルールが何通りもの診断を出すものは、診断の文言と件数まで確かめる。
- **fixture をまとめて lint する**:全部の fixture を1回の Oxlint で lint し、テストは、その結果から対象のパスの診断を取り出す。対象ごとに Oxlint を起動すると、JS plugin の読み込みと、管理画面の fixture での Tailwind CSS の design system の組み立てを毎回やり直し、fixture のテストに約53秒かかった(まとめると約2秒)。
  - まとめても、対象ごとの結果は変わらない。ファイルをまたぐルール(`import/no-cycle` など)は、lint する一覧に無いファイルもディスクから読み、自作のルールは、ファイルをまたぐ状態を持たない。全部の対象で、対象ごとに lint した結果と比べて確かめた。本番の `bun run lint` も、1回でまとめて lint する。
  - 対象の終了コードは、対象に診断が1件でもあれば失敗とする。ルールの ID の無い診断(使っていない抑制のコメントなど)も数える。fixture の設定は警告も失敗にし、使っていない抑制をエラーにするので、対象だけを lint したときの終了コードと同じになる。
  - 対象のパスが無ければ、テストを失敗させる。まとめた結果を絞り込む形では、打ち間違えたパスが空の結果を返し、診断を出さないことを確かめるテストが、空のまま通ってしまうため。
  - まとめた lint は、`tooling/lint/__tests__/` の各ファイルが `lintFixturesBeforeAll()` で登録する `beforeAll` で流し、その hook の時間の上限だけを30秒にする。最初のテストの中で流すと、単独では約2秒でも、ほかのセッションの検査と重なったマシンでは `bun test` の既定の5秒を超え、ルールと関係なく失敗した。`tooling/lint/fixture-lint.ts` を読み込むときに流す形は、`bun test` が `-t` で絞る前に全部のテストのファイルを読み込むので、lint と関係ないテストだけに絞っても Oxlint が実行される。読み込むときに hook を登録する形は、`fixture-lint.ts` がファイルをまたいで1回しか読み込まれないので、`-t` で最初のファイルのテストが1つも残らないと実行されない。
  - 手元の check で、lint に関わるファイルに触れていない変更のときに fixture のテストを飛ばすことはしない(ユーザーが決めた)。約2秒なので、飛ばす仕組みに見合わない。
- **fixture**:ルールの分類ごとのフォルダ(`comments/`(TSDoc は `comments/tsdoc/`)・`jsdoc/`・`functions/`・`imports/`・`syntax/`・`tests/`)に分け、server や管理画面だけに掛かるルールの fixture は、`apps/server/src/` のように同じパスを再現したフォルダに置く。`tooling/lint/fixtures/` は `bun test` の対象から外す(`bunfig.toml` の `pathIgnorePatterns`)。描画するライブラリを import する fixture など、実行できないものを置くため。

### 管理画面の feature の import

feature が使う外のライブラリは `src/i18n/`・`src/api/`・`src/local-store/` のモジュールに集める。
ライブラリを差し替えるときに調べて直す場所を限るため、feature に渡す形は今使うものに絞る。
差し替えへの備えは、抽象化の層を増やさず、依存する場所を限ることで担保する。

`eslint/no-restricted-imports` の否定の pattern で、自作の package(`@analemma/`)・管理画面内の相対パスと `@/`・`react` を通す。自作の package は、サブパスも含めて `!@analemma/**` の1つで通す。止めたいのは外のライブラリだけで(`apps/admin/DECISIONS.md` の「features の依存」)、1つずつ挙げると、package を足すたびに一覧を直す必要があり、直し忘れると、新しい package を使うコードを features に置けない。宣言していない package は、isolated linker が止める(リポジトリ直下の `DECISIONS.md` の「依存の入れ方」)。自作の package が中で使う外のライブラリ(`@codemirror/view` など)は、features からは止まる。`!react` は `@storybook/react` のように最後の path segment が `react` の import にも一致するので、`*/**/react` でその例外を取り消す。
既存のルールで書けるので、自作のルールは足さない。
features の import には、この pattern を使う。React Aria Components・lucide-react・tailwind-variants・Node・Bun の import も `**` が止めるため、同じ import への診断は1件で済む。
テストと story は、描画や fake の server の組み立てに外のライブラリを使える。
この制限は `src/features/` の製品のコードに掛ける。`src/routes/` には掛けない。

### 管理画面で共有する部品の import

`src/components/` の製品のコードが `src/features/` を import したり再 export したりすると、複数の feature で使う部品が特定の feature に依存する。UI の層と同じ `eslint/no-restricted-imports` の設定で、相対パスと `@/` の両方を検査する。

### server の feature の import

`src/features/` では、server 内への相対パスと `@/`、それに自作の package(`@analemma/`)を許す。自作の package は、管理画面と同じ `!@analemma/**` の1つで、サブパスも含めて通す(理由は「管理画面の feature の import」)。`/` を含む pattern は指定子の先頭から比べられるので、`example/@analemma/contract` のように途中に同じ名前がある外のライブラリは、`!react` と違い、例外を取り消す pattern を足さなくても止まる。管理画面と同じ `no-restricted-imports` の pattern で、許していないモジュールは型だけの import も含め、import ごとに1件の診断を出す。相対パスと `@/` が server の外を指していないかは、ワークスペースの境界のルールが確かめる。

用途ごとの `queries/` にある `*.query.ts` では Drizzle、`__tests__/` のテストでは `bun:test` も許す。

## 手元の検査

`bun run check` は `tooling/check/check.ts` が流す。

- **server のテストを流すか**(ユーザーが決めた):`apps/server/`・`packages/contract/`・`packages/client/`・`packages/directives/`・`packages/markdown-parser/`・`packages/markdown-html/` と、リポジトリ直下の `compose.yaml`・`bun.lock`・`bunfig.toml`・`tsconfig.base.json` のどれかに触れた変更でだけ、server のテスト(DB を使うものを含む)を流す。contract・client・directives・markdown-parser・markdown-html は server が読むので数え、ブラウザの部品の `packages/ui/` は server が読まないので数えない。リポジトリ直下の4つは、テストの DB を動かすか、全部のワークスペースが読むファイルで、lock だけが変わる更新(間接の依存が上がる)でも、server の振る舞いは変わりうる。管理画面や tooling だけのブランチで、毎回 server のテストを待たないため。流さないときは、そのことを1行出す。CI は、いつも全部流す(`check.yml` が、同じ中身を job に分けて流す。手元で全部流すには `--all` を付ける)。
- **server のテストをまとめて外す**:server のテストには、DB を使うものと使わないものが混ざっていて、パスでは分けられない。どちらも `apps/server/` と、それが import する `packages/` と、リポジトリ直下の共有のファイルしか読まないので、そこに触れていなければ、DB を使わないテストの結果も変わらない。
- **変えたファイル**:一番近いフェーズか hotfix のブランチか main(`origin/phase/*`・`origin/hotfix/*`・`origin/main` のうち、HEAD にあってそこに無いコミットが一番少ないもの)から分かれた点と、今の作業ツリーとで中身が違うファイル(コミット・ステージ・作業ツリーのどこで変えたかは問わない)と、untracked のファイル(`.gitignore` で外したものは除く)。check が確かめるのは作業ツリーの中身なので、コミットした変更を、作業ツリーで分かれた点の中身に戻したファイルは数えない(push したコミットは CI が全部流す)。stack で、ほかのブランチの上に積んだブランチでは、下のブランチの変更も数える。移したファイルは、移す前のパスも数える(server から外へ移したときも流す)。パスは `-z` で読む(既定では、日本語のパスを引用符で囲んで出し、前方一致で比べられない)。比べる元が見つからないときは、全部流す。
- **bunfig.toml の除外を引き継ぐ**:`bun test` の `--path-ignore-patterns` は、bunfig.toml の `pathIgnorePatterns` に足されず、置き換わる(確かめた)。server を外すときは、bunfig.toml を読み、その除外に `apps/server/**` を足して渡す。除外を2か所に書かないため。
- **リポジトリ直下の `bun test` を4つのプロセスに分けて流す**(ユーザーが決めた):`bun run test:root` と、check が server を外して流す、リポジトリ直下の `bun test` に、`--parallel=4 --no-isolate` を付ける。時間のほとんどは、tooling のテストが起動する git などの子のプロセスを待つ時間なので、並列に流すと縮む。プロセスの数と `--no-isolate` は、管理画面のテストとそろえる(理由は `apps/admin/DECISIONS.md` の「テストのファイルを4つのプロセスに分けて流す」)。server を除くと約30秒が 10.9・12.8 秒に、server のテストも流すと 27.8・25.5 秒になった。CPU を使う時間は2割ほど増える。`tooling/lint/` の fixture の lint が、テストのファイルを受け持ったプロセスごとに1回ずつ実行されることも、その中に含む。
- **テストの準備では、確かめない検査を流さない**:`tooling/git-hooks/__tests__/` のテストは、一時リポジトリに積む準備のコミットと merge に `--no-verify` を付ける。付けないと、1件ごとに commitlint が起動し、テストの時間の半分を占めた。PR の追加行数のテストも、コミットのメッセージの検査を通さず、`check-pull-request-size.sh` を直接流す(17.4 秒が 5.8 秒になった)。PR の検査が追加行数も確かめることは、`check-pull-request-messages.test.ts` の1件で確かめる。
- **tooling のテストに書かないもの**(ユーザーが決めた):定数の一覧・コマンドの並び・prompt の文言を写すだけのテスト、commitlint などの外の道具が決めた動き、このリポジトリに現れない入力(CR や U+2028 の改行など)のテストは書かない。元を直すたびにテストも直すことになり、壊れたことには気づけない。1つの条件を確かめる例は、条件の分かれ方ごとに1つにする。
- **check の工程を並列に実行しない**:整形の確認・lint・型検査・テストを同時に流す案は、短くなるなら採用するとユーザーが決めていたが、測るとほとんど縮まなかったので、採用しなかった。時間のほとんどはテストの工程で、lint と型検査は合わせて4秒ほどしかない。工程ごとの時間は、整形の確認 0.1 秒・lint 2.5 秒・型検査 1.4 秒・server を除くリポジトリ直下の `bun test` 64.6 秒(うち `tooling/lint` の fixture のテストが 53.2 秒)・管理画面のテスト 8.5 秒・server のテスト 23.2 秒(DB の用意を含む)。fixture をまとめて lint するようにしてから測ると、server を除くリポジトリ直下の `bun test` は 12.2・14.9 秒(うち fixture のテストが 1.6〜1.7 秒)になった。管理画面のテストは、その後の画面の追加で約141秒(4つに分けて流した時間の合計)まで延びたので、取得のやり直しの待ち時間を無くし、4つのプロセスに分けて流すようにした(`apps/admin/DECISIONS.md`)。測ると、24.6・25.1 秒になった。

  10コアの手元で、2回ずつ測った(fixture をまとめて lint する前)。

  | 流し方                    | 順に          | 同時に        |
  | ------------------------- | ------------- | ------------- |
  | server のテストも流す     | 98.1・94.2 秒 | 92.2・95.8 秒 |
  | server のテストを流さない | 71.4・71.2 秒 | 69.6・69.6 秒 |

## Stop hook

Claude Code では、作業の終わりに `tooling/hooks/stop-check.ts` が `bun run check` を流す(設定は `.claude/settings.json`)。エージェントは終わりの手順を忘れやすい。失敗したら作業を止めて直させ、2回目も失敗したら止め続けずに警告を出す。直せないまま堂々巡りになるのを防ぐため。

- 確かめるのは、セッションが今いるフォルダ(標準入力の `cwd`)を含む作業ツリー。スクリプトの場所や `CLAUDE_PROJECT_DIR` からは決めない。デスクトップアプリの worktree のセッションは、hook をメインの checkout から流すので、どちらもメインの checkout を指す。そこから決めると、セッションの変更を確かめず、触っていないメインの checkout の変更で毎回 check が動いて失敗する。
- `cwd` は、セッションがフォルダを移ると一緒に変わる。サブフォルダにいても全体を確かめるよう、git で作業ツリーの一番上のフォルダを求める。
- セッションがこのリポジトリの作業ツリーの外にいるときは、流さず、流さなかったことを知らせる。どの worktree のセッションかを確かに知る方法が無く、代わりにメインの checkout を確かめると、関係の無い失敗で作業を止めるため。
- 作業ツリーに変更が無いときは流さない。会話だけのやり取りでも、毎回 check を待たせないため。コミットした後の変更は CI が流す。
- `git status` が失敗したときは、変更があるものとして流す。

## 抑制のコメントに左右されない検査

Oxlint には、抑制のコメントを無視して実行する仕組みが無い。`oxlint-disable-line project/no-lint-suppression` のように、抑制を禁じるルールの診断さえ、コメント1つで消せてしまう。設定の `overrides` で切ることも、`foo-min.ts` のような Oxlint が飛ばす名前にすることもできる。そこで、次の約束は `tooling/structure/` のテストでも検査する。テストは `git ls-files` で一覧にした全ソースを oxc-parser で読むので、抑制のコメントにも設定にも左右されない。

- コードが800行を超えない。400行を超えるなら、ルールを外すファイルの一覧にあり、後ろにコードが続く分割の見出しがある。一覧に挙げたファイルが、今も400行を超えている。
- lint を抑制するコメントが無い。ルールを外すファイルの一覧が、外せないルールを外さず、今あるファイルだけを挙げていて、どの行にも理由がある。
- Oxlint が飛ばす名前のソースのファイルが無い。Oxlint の設定はリポジトリ直下の `oxlint.config.ts` だけ(`bun run lint` は `--disable-nested-config` で入れ子の設定を読まない)。
- 守るべきルールが Oxlint の設定で `error` になっていて、`overrides` で弱めていない。lint とテストで、行数の境目がそろっている。

lint のルールは、書いている途中で誤りに気づくための早期のフィードバックとして残す。

## 用語集の検査

`tooling/structure/` のテストが、`GLOSSARY.md` の「機械で探す語」に挙げた表記を、リポジトリの文書・コメント・文字列から探す。`glossary.ts` が用語集を読み、`prose.ts` がファイルから文を取り出し、`glossary-search.ts` が探す。コミットのメッセージからは、commit-msg の hook が探す(下の「コミットと push のときの検査」)。

- 探すのは、「機械で探す語」に挙げた表記だけ。避けたい語の多くは、別の概念を指す正しい文にも現れる(「データベース」の中の「ベース」、「DNS のレコード」「CSRF トークン」「イベントハンドラ」「消印」など)。文字だけでは意味を見分けられないので、ほかの意味ではまず使わない表記と、エージェントが書きがちな言い回し(「印を付け」「版を上げ」「指摘すること」)だけを挙げる。最初は広く探していたが、誤検知が多かった。
- 本物の用語集で検査しても、別の概念を指す正しい文が誤検知されないことを、`repository.test.ts` で確かめる。広く使う語を「機械で探す語」に足すと、このテストが落ちる。
- 読むのは「機械で探す語」の表だけで、探す表記・代わりに書くもの・探す範囲・除く範囲を、その表が持つ。ほかの表は人が読むためのもので、書き方を自由に変えられる。最初は、ほかの表の「使わない表記」から代わりの表記を引いていた。そのために補足の括弧や「(同じ)」の書き方を決めて読む仕組みが要り、用語集を読みやすい形に変えられなかった。
- 用語集の表をそのまま読み、表記を足したり変えたりしても検査のコードは直さない。用語集を唯一の出どころにするため。
- 表の形が崩れると、検査が黙って語を読み落とす。そこで、「機械で探す語」の表が無いこと、表の外にある行、列の数が合わない行、空の代わりに書くもの、空の探す範囲、`/` で終わらない探す範囲と除く範囲を、エラーにする。行の字下げは無視する。
- 除く範囲は、探す範囲の中に、同じ表記を別の意味で正しく使うフォルダがあるときに書く。「指摘すること、指摘しないこと」は、lint の診断を「指摘」と書いたときに止めるもので、`tooling/` で探す。`tooling/review/` の prompt は、レビューの指摘の意味でこの言い回しを使ってよいので、除く。探す範囲の書き方に括弧の注記を足すより、列で持つ方が、読み違えずに読める。
- 探す場所は、Markdown(コードのブロックを除く)、ソースのコメントと文字列とテンプレートリテラルの本文(oxc-parser で取り出し、識別子は見ない)、JSON の文字列。`GLOSSARY.md` と `tooling/lint/fixtures/invalid/` は除く。CSS のクラス名や HTTP の値のような、文でない文字列も探す。今の「機械で探す語」は日本語の言い回しが中心で、そうした文字列には現れないため。英字の語を足すときは、文字列の使われ方で分けることを考える。
- **使わない表記が中身のどこにも無いファイルは、構文を読まずに飛ばす**:取り出す文は、どれもファイルの中身の一部なので、中身に無い表記が文に現れることは無い。飛ばす前は、2,326 ファイルのほとんどに表記が無いのに全部の構文を読み、手元で約 1.1 秒かかった。リポジトリ直下のテストを4つのプロセスに分けると、CI で 2.3〜5.1 秒に延び、`bun test` の既定の5秒を超えて、表記が無いのに失敗した。飛ばすと、読み込みを含めて約 0.08 秒になる。時間の上限を延ばす形は、要らない構文の解析が残り、ファイルが増えるたびに延びるので採らない。
  - 飛ばすかは、探す範囲と除く範囲を見ずに、用語集のすべての表記で決める。範囲は `findBannedTerms` だけが見る。
  - 使わない表記があるのに構文を読めないソースは、黙って飛ばさずにエラーにする。表記の無いソースの構文の誤りは、lint が止める。
- コメントや文字列は、1つずつ探す。全部をつないでから探すと、テンプレートリテラルの区切りのバッククォートや、別々の文字列のかぎかっこが組になり、その間の語を見落とした。
- バッククォートの中(コードの名前。2本以上のバッククォートで囲んだものも含む)と、かぎかっこの中(語を引き合いに出しているところ。入れ子も含む)は探さない。閉じていないかぎかっこは、その行の終わりで閉じたものとする。
- 文字列は、ソースに書いたとおりの文字で探し、`\u6A5F` のようなエスケープは展開しない。行の番号を元のファイルとそろえるため。
- 日本語には単語の区切りが無いので、部分一致で探す。ほかの語の一部になっているところも数えるので、ほかの語の一部にもなる表記は挙げない。以前は、使ってよい語の一部になっているところ(「ビジネスイベント」の中の「イベント」)を数えない仕組みがあった。広く使う語を探すためのもので、探す語を絞ったので外した。
- 英字の語は、前後が英数字や `_` と続いているとき、または `-`・`.`・`/` を挟んで英数字と続いているときは数えない。ファイルの名前やパスは拾わず、文末の語は拾う。
- 改行は、LF・CRLF・CR・U+2028・U+2029 のどれも1つと数える(`source-file.ts` と同じ)。
- 単体テストは、本物の用語集に無い架空の語で書く。テストのファイルも、この検査の対象になるため。

## ほかのリポジトリの名前の検査

`tooling/structure/` のテストが、手元だけの一覧(メインの checkout の `.private/other-repositories.txt`)から名前を読み、リポジトリの全ファイルのパスと中身から探す。コミットのときは、git の hook が、ステージしたファイルのパスと中身と、コミットのメッセージからも探す。`private-name-list.ts` が一覧の場所をたどって読み、`private-names.ts` が探す。

- 一覧はコミットしない。一覧そのものに、非公開のリポジトリの名前が入るため。そのため、一覧の無い環境(ほかの人の手元や、Codex の sandbox)では探さない。一覧を持つ手元で `bun run check` を流せば止まるので、割り切る。
- 一覧は、worktree ごとではなくメインの checkout に1つだけ置く。worktree から `git rev-parse --git-common-dir` でたどる。worktree を作るたびに一覧を写さずに済む。
- 探すのは、`git ls-files` の一覧(コミットしていないが無視もしていないファイルを含む)の全ファイル。文書やコメントに限らず、コードや設定も探す。名前や中身を書いてはいけない場所は、文の中に限らないため。用語集の検査と違って、バッククォートやかぎかっこの中も探し、`tooling/lint/fixtures/invalid/` も外さない。
- 大文字と小文字は区別しない。英字で始まる名前は、前が英数字のときは数えない。英字で終わる名前は、後ろが英数字のときは数えない(短い名前が、ほかの英単語の一部で見つからないように)。`-`・`.`・`/` や日本語と続いているときは数える(パスや文の中の名前も見つける)。日本語の名前は部分一致で探す。
- コミットのメッセージは、commit-msg の hook が探す。check はコミットの前に流すので、その時点でメッセージはまだ無い。

## フォルダの整理

`tooling/structure/` のテストが、リポジトリの全ファイル(`git ls-files` で一覧にしたもの)を見て検査する。フォルダごとのファイル数を調べるには全体を見る必要があり、1ファイルずつ見る lint には向かない。

- 各フォルダの直下に置けるファイルは10個まで。サブフォルダと `AGENTS.md`・`CLAUDE.md`・`DECISIONS.md`・`README.md` は数えない。story のファイルも数える。
- story は、管理画面の `src/` と同じ相対パス(ui の package の部品は、`packages/ui/src/` の相対パスに `ui/` を付けたパス)で `apps/storybook/src/` に置く。`apps/storybook/src/` に置けるのは story と `__tests__` だけで、story を別の場所に置くと、Storybook にもテストにも載らないので、それも止める。
- リポジトリの直下と、`.` で始まるフォルダの中は検査しない(設定ファイルの置き場所がツールで決まっているため)。
- フォルダの名前は kebab-case(`__tests__` は除く)。`__tests__` の中にフォルダは作れない。部品の隣の `__stories__` は置けない(story は `apps/storybook/src/` に置く)。
- 一覧は `git ls-files -z` で取る。日本語のファイル名が引用符付きで返ってくるのを避けるため。作業ツリーから消したファイルは数えない。
- わざと約束を破る fixture を置く `tooling/lint/fixtures/invalid/` は、この検査から外す。
- 色と文字の見本(`packages/ui/src/specimens/`)と Storybook のアプリ(`apps/storybook/`。story・テスト・設定)は、テストの側(テストとテストの部品)と Storybook のアプリだけが import できる(本番のコードから読むと、色ごとの utility の決まりの外の部品や、Storybook の依存が本番に入る)。テストの部品(`src/testing/`)と同じ検査で止める。管理画面のテストがアプリを import することは、この検査ではなく、lint の `no-cross-workspace-import` と、書いていない依存を import できない lint が止める。
- テストの部品(`apps/admin/src/testing/` など)を import できるのは、テストと、Storybook のアプリの story だけ。画面の story は、テストと同じ fake の server と認証器で動かす。story は本番のビルドに入らない(Storybook だけが読む)。
- フォルダの外を import させないフォルダ(`tooling/structure/imports/self-contained-imports.ts` の一覧。今は markdown-parser の文法の層の `src/syntax/`)では、テスト以外のファイルが、フォルダの外のファイルを import していないことを確かめる(理由は `packages/markdown-parser/DECISIONS.md` の「解析」)。テストだけのフォルダの検査と同じく、import のパスを解決して、リポジトリの中の場所で確かめる。package の中は `../` で書くので、書いたパスの形を見る lint の決まりでは、外を指すかを決められない(`../` がいくつでフォルダの外に出るかが、ファイルの深さで変わる)。import の検査は `tooling/structure/imports/` にまとめる。
- server の feature(`apps/server/src/features/` の直下のフォルダ)の間と、contract のフォルダ(`packages/contract/src/` の直下のフォルダ)の間で、テスト以外のファイルの import が循環しないことを確かめる(`tooling/structure/imports/feature-cycles.ts`。理由は `apps/server/DECISIONS.md` の「feature の間の依存を循環させない」)。土台にする feature を一覧に書く形にはしない。素材を足すたびに一覧を直す必要があり、書き忘れると抜ける。素材はタグを付けるために土台を import するので、土台が素材を import すれば循環として止まる。循環に入る import を、ファイルと import 先の組で全部返す。テストのファイルは、ほかの feature の部品を使って用意してよいので数えない。
- server と管理画面の `@/` で始まる import と re-export は、それぞれの `src/` からのパスに直して検査する。`@analemma/ui/` で始まるものは、ui の `src/` からのパスに直す。どちらも相対パスと同じ場所を指せるので、同じ制限をかける。
- drizzle-kit が migration を書き出す `apps/server/src/db/migrations/` と、その下のフォルダは、フォルダ名とファイル数の検査から外す。フォルダ名と出力するファイルの数は drizzle-kit が決める。`20261121073110_create-notes/` のように名前の先頭の日時が適用する順番を表すので、kebab-case にもそろえられない。
- 同じ理由で、migration のフォルダは oxfmt の整形からも外す(`.oxfmtrc.json` の `ignorePatterns`)。drizzle-kit が書く `snapshot.json` の配列の折り返しが oxfmt と違い、`bun run check` の整形の確認で落ちた(使い捨ての migration で確かめた)。生成物を整形し直すと、生成し直すたびに差分が出る。SQL と JSON は Oxlint の対象ではないので、lint の設定は変えない。
- 並べ替えでは `localeCompare` を使わない。テストを書いている途中で、`localeCompare` が実行環境のロケールで順番を変え、テストの期待と食い違った。文字コードの順で並べる。

## 再レンダリングの期待の検査

`tooling/structure/admin/` のテストが、管理画面の state を持つフォルダ(`src/features/`・`src/components/`・`src/routes/` の直下のフォルダ)に、「再レンダリングの期待」の見出しと中身があるかを確かめる(決まりと理由は `apps/admin/DECISIONS.md` の「再レンダリングの期待」)。

- state を持つかは、製品のコード(`__tests__` の外)が `react` から `useState`・`useReducer`・`useSyncExternalStore` を import しているかで決める。フォルダの全ファイルを見るので、lint ではなくこのテストで確かめる。
- TanStack Form の値や TanStack Query の結果だけを持つフォルダは、対象にしない。どちらもライブラリが購読の範囲を絞り、state の置き場所を書き手が選ばない。
- フォルダに `DECISIONS.md` があれば、その見出しの下に1行でも書いてあるかを見る。無ければ、`apps/admin/DECISIONS.md` の見出しの下に、フォルダのパス(`src/features/passkeys/` の形)があるかを見る。
- 確かめるのは、書いてあるかまで。期待が妥当か、テストが期待を守っているかは、レビューで見る。
- 管理画面だけに掛かる検査(この検査)は、`tooling/structure/admin/` にまとめる。story を置くファイルの検査は、フォルダの検査と同じ `directories.ts` に置く。

## 排他的な boolean の props の検査

`tooling/structure/admin/exclusive-boolean-props.ts` が、管理画面と `packages/ui` の部品(`__tests__/`・`testing/`・`specimens/` の外)の props を oxc-parser で調べ、同時に true にならない(排他的な)boolean の組を止める(ユーザーが決めた)。同時に渡せない2つを別々の boolean にすると、使ってはいけない組み合わせまで型が許すため。1つの props の値(`variant` など)で表す。

- 正しい組を止めないように(ユーザーが求めた)、JSX の呼び出しで1か所でも両方を渡している組と、どちらか一方がどこでも使われていない組は止めない。
- そのうえで、次のどれかに当たる組だけを止める。JSX で一方にもう一方の否定を渡している。`defaultOpen` と `isOpen` のような、制御と非制御の組。部品の中で、一方でなければもう一方、と分けている。両方で、同じプロパティに効く class(`bg`・`text`・`rounded`・`border`・`gap-x`・`gap-y`)を切り替えている。
- 部品の定義と、別のファイルにある呼び出しを見比べるので、lint ではなくこのテストで確かめる。

## Toast ID の衝突の検査

`tooling/structure/admin/toast-ids.ts` が、管理画面の製品のコード(`apps/admin/src/` の `__tests__/` と `testing/` の外)で `useToast()` に渡す `id` と `close(id)` を oxc-parser で解析し、静的に解決できることと、別のファイル同士で固定の ID やテンプレートリテラルの先頭の固定部分が衝突しないことを確かめる。

- こうすると、全 feature の ID を1つのファイルに集めた一覧を持たなくても、各呼び出し元に ID を直接書いたまま、衝突を機械で止められる。

## コミットと push のときの検査

コミットと push のときに、git の hook(`tooling/git-hooks/`)が、`bun run check` では確かめられないものを確かめる。

- pre-commit(と、merge のときの pre-merge-commit)は、ステージしたファイルのパスと中身から、ほかのリポジトリの名前を探す。名前の一覧は手元にしか無く、CI では探せないため。作業ツリーでなく、ステージした中身を読む。
- commit-msg は、commitlint でメッセージの形を確かめ、メッセージから、ほかのリポジトリの名前と、用語集の「機械で探す語」に挙げた表記を探す。メッセージは、check の時点ではまだ無い。PR では、CI も同じ検査を、PR のコミットのメッセージとタイトルに掛ける(下の「CI」)。
- 整形・lint・型検査・テスト(ファイルの中の「機械で探す語」の検索を含む)は、コミットのときには流さない。CI と役割が重複するため(ユーザーが決めた)。時間の問題ではない。測ったときは、ステージした32ファイルで、整形0.1秒・lint 0.4秒・型検査0.5〜0.8秒と速かった。

### 初めての push のときの検査

pre-push は、リモートにまだ無いブランチを push するときにだけ、PR の追加行数を、PR を作る前の上限(500行)で確かめる。数えるのは、下の「CI」の「子の PR の追加行数」と同じスクリプト。

- 手元のコマンドを流すかは、エージェントが覚えているかで決まり、流さずに作った PR が CI で落ちていた。初めての push は PR を作る直前に当たり、どのエージェントでも人でも通る。
- push のたびには確かめない(ユーザーが決めた)。PR を作った後の直しで増える分は、CI の上限(800行)が止める。
- hook は PR の base を知らない。リモートのブランチと、同じ push で送るほかのブランチのうち、push するブランチにしか無いコミットが一番少ないものを、base と見なす。コミットは、push するブランチの first-parent の履歴で数える(フェーズのブランチに main を取り込むブランチで、取り込んだ main のコミットまで数えると、main が base に選ばれ、フェーズの変更の全体を数えてしまう)。stack では、下のブランチを先に push するか、同じ push で送れば、上のブランチは自分で足した分だけを数える。
- 同じ push で送るブランチのうち、push するブランチを含むもの(stack の上のブランチ)は、base の候補にしない。候補にすると、下のブランチの追加が0行になる。
- 行数のスクリプト(bash)を呼ぶだけなので、bash で書く。

### hook の入れ方

git の `core.hooksPath` を、コミットしたフォルダ `tooling/git-hooks` にする。`bun install` が、リポジトリ直下の package.json の `prepare` で `install.ts` を流して設定する(Bun は install・add・remove のたびに `prepare` を流す。実測)。

- 相対パスの `core.hooksPath` は、hook を流す worktree の直下を起点に解決される(git 2.39 で実測)。設定は全 worktree が共有するが、どの worktree でも、その worktree のブランチにある hook が実行され、hook の無い古いブランチでは何も実行されない。
- hook を入れるツールは使わない。依存が増えるうえに、どれも worktree と合わない。lefthook と simple-git-hooks は、全 worktree が共有する `.git/hooks` に hook を書くので、ある worktree で入れた hook が、ほかの worktree でも実行され、その worktree のブランチにある hook と食い違う。lefthook 2.2.2 が書く hook は、lefthook の実行ファイルが見つからないと、メッセージを出すだけでコミットを通す(手元で確かめた)。husky は、hook を置くフォルダが gitignore した生成物で、そのフォルダをまだ作っていない worktree では、黙って hook が実行されない。
- `install.ts` は、パッケージの直下が git のリポジトリの直下のときだけ設定する。tarball をほかのリポジトリの中に展開したときに、そのリポジトリの設定を変えないため。

### コミットのメッセージの形

設定はリポジトリ直下の `commitlint.config.ts`。`@commitlint/config-conventional` を extends し、type と scope の一覧はこの設定にだけ書く。

- commitlint は、CLI のファイルを Bun で直接流す。bin の shebang は node で、`bun --bun run` は一時フォルダに `node` の symbolic link を作るので、書き込めない sandbox では Node で動いて失敗した(Codex の sandbox で確かめた)。
- config-conventional のルールのうち、日本語の件名に合わないものを変えた。
  - `subject-case` を外す。日本語の文字に大文字と小文字が無いので、英語の語で始まる件名(「README を直す」「Hono を入れる」など)をエラーにしていた。
  - `subject-full-stop` で止める文字を `。` にする。
  - `header-max-length`(文字の数で100)を外し、1行目を半角に換算して100文字までにするルール(`header-max-width`)を足す。文字の数で数えると、日本語だけの1行目は、英語の200文字分の幅まで通る。これまでのコミットの1行目は、一番長いもので半角に換算して83文字。
  - `body-max-line-length`・`footer-max-line-length` を外す。日本語の文は空白で区切らないので、決まった文字の数で折り返すと、語や文の途中に改行が入る。
  - `body-leading-blank`・`footer-leading-blank` を、warning から error にする。warning ではコミットが通ってしまうため。
  - 件名に日本語(ひらがな・カタカナ・漢字)を求めるルール(`subject-japanese`)を足す。
- 足したルールは `tooling/git-hooks/commit-rules.ts` に置き、幅の上限もルールの中に書く。commitlint のルールは `(parsed, when, value)` の3つの引数で呼ばれ、設定から値を受け取ると `max-params` に掛かるため。
- テストは、例のメッセージを CLI に渡して、通らなかったルールの名前を確かめる。`@commitlint/lint` を直接呼ぶと、parser の設定の型が `unknown` で、型のキャスト無しには渡せない。

### コミットのメッセージの中身

- commitlint のルールにはしない。commitlint は、merge・revert・`fixup!`・`amend!` のメッセージを、ルールを1つも流さずに通すが、ブランチの名前が入る merge のメッセージや、rebase で元のメッセージを置き換える `amend!` の本文も探したい。
- git が消すコメント(`core.commentChar` で始まる行)と、`git commit --verbose` の scissors の行から後(diff)を除いてから探す。コメントには消したファイルのパスが、diff には消した行が入るので、名前を消すためのコミットを止めないため。
- 「機械で探す語」は、探す範囲が「リポジトリ全体」の表記だけを探す。メッセージは、どのフォルダにも属さない。

## CI

GitHub Actions の workflow を、`.github/workflows/` に2つ置く。job の名前(`check`・`commit-messages`)は、main・フェーズのブランチ・hotfix のブランチの ruleset で、通ることを必須にする check として登録した名前なので、変えるときは ruleset も直す。

- **`check`**(`check.yml`):PR と、main・フェーズのブランチ・hotfix のブランチへの push で、`bun run check --all` と同じ中身(整形の確認・lint・型検査・テスト)を流し、client をビルドして CLI を1回流す(`packages/client/DECISIONS.md`)。
- **job を分けて並列に実行する**(ユーザーが決めた):1つの job で順に流すと、4分20秒のうち、テストが約220秒(server と tooling が約70秒、管理画面が約150秒)を占めた。`static`(整形の確認・lint・型検査・CLI)・`test-server`(`bun run test:root`。リポジトリ直下の `bun test` が流す、server・`packages/`・tooling と、管理画面と Storybook のアプリの `__tests__/` のテストと、`packages/markdown-editor` で流す本文のエディタのテスト)・`test-admin`(`bun run test:admin`。管理画面の `src/` のテスト)・`test-ui`(`bun run test:ui`。ui の package の `src/` のテスト)・`test-storybook`(`bun run test:storybook`。Storybook のアプリの `src/` のテスト)の5つの job に分けて並列に実行し、全体を、一番遅い job の時間にする。lint や型のエラーも、テストを待たずに分かる。整形・lint・型検査は合わせて約17秒なので、3つに分けても速くならず、1つの job にまとめる。HEIC と AVIF のコマンドは、server のテストだけが使うので、`test-server` にだけ入れる。
- **必須にする check の名前を変えない**:ruleset が必須にしているのは `check` という名前の job なので、5つの job の結果をまとめる job を `check` の名前で置く。前の job が落ちても飛ばされないよう `if: always()` を付け、5つの結果がどれも `success` のときだけ通す(飛ばされた job は、通ったものとして扱われるため)。
  - PR の CI は、その時点の base に merge した中身で動くので、ある PR の最後の CI が、別の PR が入る前に動いていると、2つを合わせた中身では一度も CI が動かない。そこで ruleset で、PR の branch が base の先端を含む中身で CI に通っていることを、merge の条件にする(必須にする check に付ける、ruleset の strict required status checks。ユーザーが決めた)。それぞれ通った2つの PR が、合わせると落ちてフェーズのブランチを壊すのを、入る前に止める。先端を取り込むときは、「Update branch」で merge commit を作らず、rebase で合わせる(stack の linear history と同じ考え方)。
  - main・フェーズのブランチ・hotfix のブランチへの push でも流し、入れた後の中身を確かめる。手元と違い、変えたファイルにかかわらず server のテストも流す(「手元の検査」)。テスト用の PostgreSQL は、手元と同じく `bun run test:root`(`test:prepare`)が Docker Compose で起動する(リポジトリ直下の `DECISIONS.md` の「PostgreSQL の用意」)。
- **`commit-messages`**(`commit-messages.yml`):PR で、PR のコミットのメッセージと、PR のタイトルを確かめる。merge の方法は、merge commit・squash・rebase のどれも許す(リポジトリ直下の `DECISIONS.md` の「ブランチとレビュー」)。merge commit と squash では、PR のタイトルが、merge 先に残るコミットの1行目になり、merge commit と rebase では PR のコミットもそのまま残るため。
- **子の PR の追加行数**:PR を作る前に上限超過に気づけるよう、必須のタイトル検査で追加行数も確かめる。手元と CI で同じスクリプトを使い、数え方をそろえる。上限だけを分け、環境変数 `GITHUB_ACTIONS` があれば CI の上限(800行)、無ければ PR を作る前の上限(500行)で止める。
  - 製品のコードでないものは、パスで見分けられるものだけを外す(`__tests__` のフォルダ、`*.stories.ts`・`*.stories.tsx`、`.md`、`tooling/lint/fixtures`)。`__tests__` の外に置いたテスト用のコード(テストの DB の用意など)は、パスの決まりが無いので数える。
  - stack では、その PR で増えた分だけを読むので、base と head の共通の祖先からの差分を使う。
  - フェーズのブランチに main を取り込む PR(head が、base に無い main のコミットを含む)では、base の first-parent の履歴で head が含む一番新しいコミットに、取り込んだ main を merge した中身からの差分を使う(取り込んだ後に base が進んでも、進んだ分を数えないため。base と head の共通の祖先は、取り込みの PR が重なると main の側のコミットになりうるので使わない)。main の hotfix は main に入るときに数えてあるので、取り込みで数え直すと、コンフリクトの解消が無くても上限を超える。コンフリクトを解消した行や、取り込みのときに足した行は数える。
  - フェーズか hotfix のブランチを環境用のブランチ(`main`・`develop`・`staging<番号>`)に入れる PR は、子の PR で数えた変更を運ぶので、数えずに通す(同じリポジトリの中の PR だけ)。
- **workflow を分ける**:`commit-messages` は、PR のタイトルを直したとき(`edited`)にも流す必要がある。`check` を同じ workflow に置くと、タイトルや本文を直すたびに `check` も動く。job の `if` で `check` を飛ばすと、飛ばした job は通ったものとして扱われ、落ちていた `check` が、タイトルを直しただけで通ったことになる。同じ理由で、本文だけを直したときも `commit-messages` を飛ばさない。

### メッセージの検査

- **同じ検査を2か所に書かない**:`tooling/ci/check-pull-request-messages.ts` は、メッセージを1件ずつ一時ファイルに書き、commit-msg の hook のスクリプト(`tooling/git-hooks/commit-msg.ts`)にそのまま渡す。hook の検査を変えれば、CI の検査も変わる。`#` で始まる行の扱いも hook と同じになる。
- **範囲は PR のコミットだけ**:`git rev-list` で、`pull_request` イベントが渡す base の SHA から head の SHA までをたどる。main に入ったコミットは、入るときに確かめてある。検査を厳しくしても、過去のコミットで PR が落ちないようにするため。履歴をたどるので、checkout は `fetch-depth: 0` にする。
- **PR のタイトルは、merge 先に残る1行目として確かめる**:merge commit と squash は、どちらもタイトルの後ろに ` (#番号)` を足して1行目にする(リポジトリの設定で、1行目を PR のタイトルにしてある)。確かめるのは番号を足した1行目なので、半角に換算した幅は番号まで含めて数える。
- **PR の本文は確かめない**:merge commit と squash のコミットの本文を空にする設定にしてあり、PR の本文は履歴に残らない。本文も残す設定にするなら、本文も確かめる。
- **タイトルは環境変数と標準入力で渡す**:`${{ }}` で `run` に直接書くと、タイトルがシェルのスクリプトの一部として展開され、タイトルに書いたコマンドが実行される(script injection)。引数でなく標準入力で渡すのは、`-` で始まるタイトルを option と読ませないため。
- **ほかのリポジトリの名前は探さない**:CI には名前の一覧が無い(一覧は手元にだけ置くため)。名前は、手元の `bun run check` とコミットのときの hook が探す。
- **このスクリプトのテストだけ、時間の上限を30秒にする**:メッセージ1件ごとに、hook と commitlint の Bun のプロセスを起動し、1件に約0.3秒かかる(git の用意は1テストで約0.07秒)。テスト7つを同時に流すと、ファイル全体で約3秒かかり、load average(1分)が33のマシンでは3.4〜4.4秒と、`bun test` の既定の5秒に近づく。1テストのメッセージは、最小の2件(コミット1件とタイトル)に近く、全部で18件のうち減らせるのは数件だけなので、減らさずに `setDefaultTimeout` で `tooling/ci/__tests__/check-pull-request-messages.test.ts` だけ延ばす。メッセージを hook に1件ずつ渡す形は、「同じ検査を2か所に書かない」のとおり変えない。

### セキュリティと実行環境の設定

- **`permissions` は `contents: read` だけ**:どちらの job も、リポジトリを読むだけで何も書かない。既定の権限はリポジトリの設定で決まり、書き込みを含む設定にもできる。最上位で決めていることを、`tooling/structure/` のテストが確かめる。
- **checkout の `persist-credentials: false`**:token を `.git/config` に残さない。後の step(依存の install で実行される script を含む)から token を読めないようにする。
- **actions はコミットの SHA で固定する**:タグは付け替えられるので、同じタグでも別のコードが実行されうる。SHA だけでは何のバージョンか読めないので、行末のコメントにバージョンを書く(設定ファイルにコメントを書かない約束の例外。リポジトリ直下の `DECISIONS.md`)。形は `tooling/structure/` のテストが確かめる。上げるときは、SHA とコメントを一緒に直す。
- **`concurrency`**:PR は番号ごとにまとめ、新しい実行が古い実行を止める。main・フェーズのブランチ・hotfix のブランチへの push の実行は SHA ごとに分け、新しい実行で古い実行を止めない。どのコミットにも結果を残すため。
- **runner を `ubuntu-26.04` に固定する**:`ubuntu-latest` は GitHub が切り替えるので、Docker や Compose のバージョンが知らないうちに変わる。
- **`timeout-minutes`**:既定の6時間は長すぎる。テストの job は15分、`static` は10分、結果をまとめる `check` と `commit-messages` は5分にする。
- **依存を cache しない**:`bun install` は CI で1秒かからない(810ms。実測)。cache の action を足すほどではない。

## レビューのスクリプト

`bun run review`(`tooling/review/review.ts`)が、1つの観点のレビューを1回流す。進め方と理由は、リポジトリ直下の `DECISIONS.md` の「ブランチとレビュー」にある。

- **prompt**:`tooling/review/prompts/` に、観点ごとのファイル(見る範囲・見ない範囲・重要度の基準)と、どの観点にも共通の `common.md`(読み取り専用や根拠の明示などの最小ルールと出力の形)を置く。スクリプトは、読むものの場所と「割り切ったこと」を添えて組み立て、出力の形を最後に置く。prompt を Markdown にするのは、コードの文字列より読み書きしやすく、用語集の検査にも掛かるため。ランタイムの実害や再現経路を求める基準を `common.md` に置くと、`architecture` 等の設計・配置の歪みまで「今は動くから実害無し」として抑え込まれるため、重要度の基準とエッジケースの扱いは観点ごとに分ける。また、`architecture.md` では違和感や不自然な依存に対して表面的な対症療法を安易に提案させず、状態設計や責務配置といった根本的な設計の合理性から問題を問い直させる。lint のルールや `DECISIONS.md` に従うためだけの置き場所や受け渡しを見つけたときは、ルールの側を疑わせる。レビューがルールを前提にすると、ルールが古くなって生まれた配置の歪みを、ルールどおりとして見逃すため。
- **レビューさせる中身**:レビューするコミットの中身を、`git archive` で一時フォルダに書き出し、そこを外部の CLI の作業フォルダにする。作業ツリーの状態(コミットしていない変更や、別のブランチを checkout した worktree)に左右されず、どの worktree から流しても、同じものを見せられる。コミットしない手元のファイル(`AGENTS.local.md`・`.private/`)も見せない。
- **差分とコミットのメッセージ**:書き出した中身には git の履歴が無いので、差分(`git diff base...head`)とコミットのメッセージを、別のファイルにして渡す。Claude Code は shell を使えない設定で呼ぶので、どのみち差分はファイルで渡す必要がある。
- **割り切ったこと**:レビューするコミットの全 `DECISIONS.md` から「## 割り切ったこと」の節を集め、prompt に書き込む。ファイルの場所を渡すだけより、確実に読ませられる。コードのブロックの中の、見出しの形の行では区切らない。
- **読み取り専用**:Codex は `-s read-only`、Claude Code は `-p --permission-mode dontAsk --tools Read,Glob,Grep` で呼ぶ。コマンドの組み立てを純粋関数にし、読み取り専用で呼ぶことをテストで確かめる。外部の CLI を実際に呼ぶ部分はテストしない。
- **モデルの選び方**:観点ごとのモデルは `perspectives.ts` に記す。`architecture` は実装を担当するエージェントに応じて `--reviewer` でモデルを選ぶ(`astra`:Codex `gpt-6.2-astra` `xhigh`、`neon`:Antigravity `gemini-4-neon-high`(Claude Code 実装時の既定)、`opus`:Claude Code `opus` `high`、`opus-xhigh`:Claude Code `opus` `xhigh`)。`--reviewer` を省略して誤ったモデルで流すのを防ぐため、選択式の観点では `--reviewer` を必須にし、固定の観点では `--reviewer` を断る。`logic` は Antigravity の `gemini-4-neon-high`、`wording` は `gemini-4-hydrogen-high`、`security`・`coherence`・`accessibility`・`ui` は Codex の `gpt-6.2-sol`(`xhigh`)で流す(ユーザーが決めた)。使えないときはユーザーに聞く。
- **`agy` の呼び方**:書き込みや実行を承認しない既定のモードに `--sandbox` を付け、レビューするコミットの中身を書き出したフォルダで流す。`--mode plan` は、答えの代わりに計画のファイルを作るので使わない。prompt は標準入力で受け取らないので、`--print=` の引数で渡す。
- **`claude` の呼び方**:`-p` で非対話実行し、`--permission-mode dontAsk` と `--tools Read,Glob,Grep` で読み取り専用に絞る。`git archive` で展開した作業フォルダには `.claude/settings.json` の `Stop` hook が含まれるが `.git` と `node_modules` が無いため、`--setting-sources user` と `--settings '{"disableAllHooks":true}'` を渡してプロジェクトの hook が動いて出力が壊れるのを防ぐ。`--add-dir` で差分とコミットのメッセージのフォルダを渡し、prompt は標準入力から渡す。
- **古い base のブランチ**:`--base` に渡した手元のブランチが、origin の同じ名前のブランチより古い(その祖先にある)ときは、流さずに止め、`git fetch` してから `origin/<ブランチ>` を渡すよう伝える。古い base と比べると、base に入ったほかの PR の変更まで差分に入り、費用がかさみ、範囲の外の指摘も出る。origin の方に黙って替えると、prompt に書く base の名前と、比べたコミットが食い違う。手元の方が新しいときと、分かれたときは、手元のまま比べる。stack で、まだ push していないコミットを持つ手元のブランチに積むときに要る。
- **`--head` にコミットを許す**:手元のブランチの名前に加え、`git rev-parse` で1つのコミットに解決できる名前も渡せる(ユーザーが決めた)。両方に当てはまる名前はブランチとして扱う。直したコミットだけを見る2回目のレビューや、PR の先端のコミットをレビューするときに、手で材料をそろえる手間を省ける。コミットを渡したときも今のブランチのフォルダを使う(ユーザーが決めた)。これでブランチごとの回数がそろう。detached HEAD から流すときは、手元のブランチを渡す。
- **結果の置き場所**:メインの checkout の `.private/reviews/<ブランチ>/` に、`<観点>-<回>.md`(結果)を書く。流すごと(試行ごと)に、`<観点>-<回>.<試行>.json`(試行の記録)・`<観点>-<回>.<試行>.prompt.md`(prompt)・`<観点>-<回>.<試行>.log`(外部の CLI の出力)を書く。`<ブランチ>` はレビューするブランチの名前とし、コミットを渡したときは今のブランチの名前とする。コミットしない。worktree を消しても残り、どの worktree から流しても、同じブランチの回数がそろう。メインの checkout は、ほかのリポジトリの名前の一覧と同じく、`git rev-parse --git-common-dir` でたどる。
- **回数**:今の回は、結果のファイルの一番大きい番号の次にし、観点ごとの上限(すべて最大2回)を超えたら流さない。文書だけの上限は守られないため(リポジトリ直下の `DECISIONS.md` の「境界はツールで強制する」)。
  - **`architecture` の判定**:`tooling/review/plan/`(`bun run review:plan`)が、git diff(リネーム時は移動元 `previousPath` も含む)から `skip`(0回)・`light`(最大1回)・`full`(最大2回)を算出し、`--max-rounds` 未指定時の既定上限とする。非製品コードの除外パターンは `tooling/ci/check-pull-request-size.sh` と一致することをテストで確かめる。
    - `full`:保護対象ファイル・`packages/ui/` の変更(判定は `tooling/review/plan/protected-policy-paths.ts` の `findProtectedPolicyPaths`)、設計の境界や土台になるファイル(`packages/contract/`・`apps/server/src/db/{schema,relations,migrations}`・`apps/server/src/{app,router,procedures}.ts`・`apps/admin/src/{routes/,app/router.ts}`・`package.json`)の変更、複数のワークスペースにまたがる変更、製品コード 7 ファイル以上または追加 201 行以上の変更、Stacked PR の一括レビュー(`--stack`)。
    - `light`:`packages/*` 共有パッケージの製品コード変更、新規追加・リネーム、または製品コード 3〜6 ファイル・追加 51〜200 行。
    - `skip`:それ以外の既存製品コード 2 ファイル以下かつ追加 50 行以下(または非保護の文書・テスト・story のみ)。
  - **2回目からの範囲**:前回の結果と採否の記録、前回の head から今の head までの差分(直したコミット)を添え、前回の指摘が解消したかと、直しで触った呼び出し元への影響を確かめさせ、新しい指摘を直したコミットの範囲に絞る(ユーザーが決めた)。毎回ブランチの全体を見直させると、前回の指摘が解消したかを確かめないまま、前からあった別の問題と、直しへの指摘が混ざって往復が続くため。
  - **`--full` が要るとき**:仕様を変えたとき・別の PR を取り込んだとき・直しの影響が広がったときは、直したコミットの外にも影響が出るので、`--full` で全体を見させる(前回の結果と採否は添える)。前回の head が今の head の祖先に無い(rebase した)ときと、前回の試行の記録が無いときは、直したコミットを決められないので、全体に切り替えずに止まり、`--full` を求める(ユーザーが決めた)。前回の判定を読めなかったときも、全体をレビューし終えたか分からないため、結果を残して `--full` を求める。黙って全体に切り替えると、範囲が広がったことに気づかないまま、重いレビューが実行される。
  - **2回目からの prompt**:`prompts/rereview.md`(前回の指摘)と `prompts/fixes.md`(直したコミット。`--full` では添えない)。前回の結果と採否の記録は、差分と同じフォルダにコピーして渡す(`agy` と `claude` は、作業フォルダと `--add-dir` で渡したフォルダの外を読めない)。
- **レビューしたコミット**:prompt の頭に、base と head のコミットの SHA を書く。ブランチをレビューするときは、ブランチの名前も添える。prompt は結果と同じフォルダに残るので、結果ごとに、どのコミットをレビューしたかが分かる。SHA は最初に1回だけ決め、差分があるかの判定・書き出す中身・差分・コミットのメッセージ・「割り切ったこと」に同じ組を使う。流している間にブランチが進んでも、記録とずれず、差分の無いレビューも実行されない。観点ごとに流すので、ある観点が LGTM になった後に、別の観点の指摘を直すコミットを足すことは普通に起きる。そのコミットは PR の本文の観点の表に書き(リポジトリ直下の `AGENTS.md`)、流し直す決まりは足さない。足すと、観点の数だけ回数と費用が増える。
- **結果の最後の行**:`VERDICT: LGTM` か `VERDICT: CHANGES_REQUESTED` のどちらかにさせ、スクリプトが読んで判定を出す。形から外れたら、読めなかったと出して終了コード1で終える。崩れた形を推し量って読むと、LGTM でないものを LGTM と取り違えうる。
- **失敗**:外部の CLI が失敗したときや、結果が空のときは、結果のファイルを消し、その回を数えない。外部の CLI の出力は `.log` に残す。試行ごとにファイルの名前を分け、失敗した試行の prompt・出力・記録を、同じ回の次の試行で上書きしない。結果(`<観点>-<回>.md`)は回ごとに1つで、失敗した試行では消す。prompt と出力を回ごとの名前で書くと、次の試行が上書きし、どの試行がなぜ失敗したかを後から確かめられない。
- **試行の記録**:流すごとに、runner・実際に使ったモデル(Codex は reasoning effort も)・観点・base と head・始めた時刻と終わった時刻・終わった理由(`lgtm`・`changes-requested`・`unreadable-verdict`・`failed`)と、外部の CLI の終了コードを記録する。外部の CLI を起動する前に記録を書き、終わったときに終わった時刻と理由を足す。途中で止まった試行は、終わった時刻の無い記録として残る。どのモデルで流したか、何回失敗したかを、ブランチの名前やチャットから推し量らずに、記録から数えるため。
- **採否の記録**:指摘を片付けた担当が、その場で `bun run review:decide` を流し、指摘の番号・採否・直したコミットの SHA か根拠を、`<観点>-<回>.decisions.jsonl` に1行ずつ足す。PR の本文やチャットから採否を拾い直さずに、直した・退けた・割り切った・低のまま残した件を数えるため。エージェントの環境によっては、worktree からメインの checkout の `.private/` に直接書けないので、script が書く。結果にある指摘の番号と、コミットに解決できる指定だけを受け付け、SHA は省かない形で書く。行を足すだけで書き換えないので、直した後に戻したときは、同じ番号に新しい行を足す(後の行が今の採否)。
- **観点ごとの重要度の基準**:`logic`・`security` などのバグ検出系の観点では、普段の利用や開発で起きる実害と再現経路(悪用経路)を基準にして見当違いなエッジケースを省く。一方、`architecture`・`coherence`・`wording` などの設計・整合・言葉の観点では、ランタイムの実害の有無ではなく配置・境界・責務・保守性・一貫性の歪みそのものを基準にする。

## スペルチェック

エディタの Code Spell Checker(cspell)が、プロジェクトやライブラリの語に波線を出し、本当の綴りの誤りが埋もれていた。リポジトリ直下の `cspell.json` に辞書を置き、エディタと CLI の両方が読む。

- **フェーズの終わりに1回だけ集める**(ユーザーが決めた):知らない語の大半は、プロジェクト・ライブラリ・PostgreSQL の語で、本当の綴りの誤りは少ない。PR のたびに辞書を手入れさせるのはノイズなので、`bun run check` にも CI にも入れない。
- **CLI は依存に足さない**:`bunx cspell@<バージョン>` の形でバージョンを固定し、一時的に取ってくる。フェーズの終わりにしか流さないものを、毎回の `bun install` で入れないため。
- **`words` と `ignoreWords` を分ける**:`words` はプロジェクトの語で、エディタが綴りの候補にも出す。テストのデータ(base64 の切れ端、URL のエンコード)、わざと崩した綴り(未知の引数を試す `--urll` など)、コードの断片(正規表現の文字の集まり、option の一部など)は `ignoreWords` に置き、候補に出さない。

## query のファイルの置き場所

`tooling/structure/__tests__/repository.test.ts` は、server の `src/` にある `*.query.ts` が `queries/` の直下にあることを確かめる。ほかの query を呼ぶファイルも同じ場所に置くので、Drizzle の import の有無にかかわらず名前で検査する。

## 画面差分の自動比較

リファクタリングの前後で見た目が崩れていないかを機械で確かめるため、`tooling/visual-diff/` に Storybook の静的ビルド同士を比べるスクリプト(`bun run visual-diff`)を置く。

- **手元実行に限り、CI には入れない**(ユーザーが決めた):CI でブラウザを起動すると実行時間と環境差のノイズが増えるため、`bun run check` や `check.yml` には組み込まない。純粋な関数と静的サーバーのユニットテストだけを通常のテストで流す。
- **`playwright-core` を使う**:手元の Playwright キャッシュの headless ブラウザ(Chromium・WebKit)を `headless: true` でそのまま使い、ウィンドウを表示せずに 360px・1280px × light・dark を撮影して `pixelmatch` で比べる。
- **アニメーションによる誤報を防ぐ**:ブラウザの context を `reducedMotion: "reduce"` で作り、初期化スクリプトで全要素の animation・transition の長さと遅延を `0s`・キャレットを透明に固定したうえで、`document.fonts.ready`・画像読み込み・DOM の高さと文字数の安定を待ち、`animations: "disabled"` で撮影する。
- **ビルドのキャッシュ**:比較元の git ref は一時 worktree で静的ビルドし、メインの checkout の `.private/visual-diff/builds/<SHA>/` にキャッシュする。同じ base に対して続けて比べるときに再ビルドを省ける。

## 重複・使われていないコード・複雑度(jscpd)

コードの重複・使われていないコード・複雑度を、jscpd で数える。`bun run quality` が、3つから出す健康度(0〜100)と、それぞれの大きいものを出す。重複の一覧は `bunx jscpd@5.4.3 .`、使われていないコードの一覧は `bunx jscpd@5.4.3 . --dead-code` で見る(設定はリポジトリ直下の `.jscpd.json`)。

- **フェーズの終わりの反省会で見る**(ユーザーが決めた):`bun run check`・CI・レビューには入れない。重複には受け入れるべきもの(ui の `TextArea` と `TextField` のように、部品ごとにラベル・補足・誤りを結ぶ形)があり、直すかはどの道人が決める。
- **結果を理由にコードを勝手に直さない**(ユーザーが決めた):結果は、直すもの・受け入れるもの・判断が要るものに分けてユーザーに示し、直すのはユーザーが決めたものだけにする。
- **CLI は依存に足さない**:スペルチェックと同じく、`bunx` でバージョンを固定して取ってくる。フェーズの終わりにしか流さないものを、毎回の `bun install` で入れないため。
- **テストと story も読む**:使われていないコードは、入口から import をたどって決める。テストと story を読まないと、テストの中で使う fake の server(`apps/admin/src/testing/`)まで使われていないと数える。そのため、重複の割合にもテストと story が入る。
- **import と re-export の並びは重複に数えない**(`ignorePattern`):同じ部品を使うファイルは import の並びが似るので、中身に重複が無くても重複に数えていた。
- **入口を足す**(`deadCode.entry`):次の2つは、jscpd が使われていないと数えるので、入口に足す。入口はファイルで書き、フォルダの全体を入口にしない。フォルダの中で使われなくなったファイルを見落とすため。
  - import ではなくファイルの外から読まれるファイル:`vite.config.ts` が URL で読む `apps/admin/src/preferences/boot.ts`、`bunfig.toml` の preload(`packages/ui/test-setup/`・`packages/markdown-editor/test-setup/`)、git の hook と Claude Code の hook が流すファイル。
  - テストか story からだけ import する、それ自体が目的のファイル:テストで検査を書く tooling の部品(`tooling/structure/` の一部・`tooling/dependencies/`・`tooling/lint/fixture-lint.ts`・`tooling/ci/pull-request-fixture.ts`)と、Storybook のための色の見本(`packages/ui/src/specimens/color-specimen.tsx`)。jscpd は、テストと story からだけ import するファイルを「テストからだけ使う」と数える。テストのファイルを入口にしても変わらない。
- **worker の fixture は読まない**:`worker-fixtures/` は、テストが worker に文字列のパスで渡すので、使われていないと数える。fixture なので、ほかの fixture と同じく重複も数えない。
- **複雑度はファイルごとの合計**:jscpd の複雑度はファイルの分岐を合計した値で、50以上のファイルにある行の割合を点にする。関数ごとの複雑さではないので、長いファイルほど高くなる。

## 割り切ったこと

- **TSDoc の言い回しの検査**:`tsdoc-role-only` は条件・例・補足・理由の言い回しを正規表現で見るので、すり抜けも誤検知もある。文の意味を読むには、日本語の構文の解析が要る。すり抜けはセルフレビューで見て、誤検知は言い回しを外して直す。
- **字下げのコードのブロック**:用語集の検査は、Markdown の、4つの空白で字下げしたコードのブロックを扱わない。コードはフェンスで書くので、受け入れる。
- **server からの、管理画面だけが使うサブパスの import**:server の features が `@analemma/directives/editor`(エディタでの表示方法)を import しても、lint と型検査は止めない。サブパスごとに許す相手を分けると、package の入口を足すたびに一覧を直す必要がある。中身は DOM を使わない自作の関数で、import しても server の動きは変わらない。
- **`Promise.allSettled`・`Promise.any`**:どちらも失敗を値に変えられるが、`no-catch-outside-entry` は止めていない。結果の型に失敗が出るので、握りつぶしがコードから見える。使う場面が出たら、止めるかを決める。
- **`import()` のほかの読み込み**:`no-dynamic-import` は `import()` だけを止める。`import.meta.require` や `node:module` の `createRequire` を使えば、境界の外のモジュールを読み込めるが、普通は書かない形なので止めていない。
- **React の effect の間接的な呼び出し**:effect を `const run = useEffect` で別の変数に代入したり、`const { useEffect } = React` と分割代入したりすると、その変数からの呼び出しは診断を出さない。React の import をそのまま使うのが普段の書き方で、代入後の値まで追跡する手間に見合わない。`React.useEffect(…)` のようにドットで呼ぶ形は検査し、`React["useEffect"](…)` の形は見ない。
- **`-m` で書いたメッセージの `#` の行**:git は、エディタを開かないとき(`-m`・`-F`)はコメントを消さないが、commit-msg の検査は `#` で始まる行を読まない。エディタで書いたときの git のコメントと見分けられないため。commitlint も同じ扱いをする。`core.commentChar` を `auto` にしたときも、`#` として扱う。どちらも、普通の使い方では起きないので受け入れる。
- **commitlint の既定の除外**:commitlint は、本文のどこかに `Merge branch …` のような行があるメッセージや、`1.2.3` だけのメッセージを、形を確かめずに通す。普通のメッセージには現れず、通っても、名前と「機械で探す語」の検索は実行されるので、受け入れる。
- **既にある hook**:`install.ts` は、ほかの `core.hooksPath` があれば置き換える(前の値を出す)。そのため、`.git/hooks` の hook も実行されなくなる。このリポジトリでは、ほかの hook を使っていない。
- **PATH に Bun が無い環境**:hook は `bun` を PATH から探すので、PATH を引き継がない GUI の git クライアントなどでは、hook が失敗してコミットできない。黙って通すより安全なので受け入れる。
- **PR のタイトルの句点**:確かめるのは ` (#番号)` を足した1行目なので、タイトルを `。` で終えても `subject-full-stop` では止まらない。merge commit と squash の1行目は番号で終わり、句点では終わらないので受け入れる。
- **hook を通らないメッセージの中の名前**:PR のタイトルと本文、GitHub の画面で作ったコミット(レビューの提案の取り込みなど)のメッセージは、手元の hook を通らない。CI にも名前の一覧が無い。一覧を CI に渡すと、一覧そのものを GitHub に預けることになり、見つけた名前も公開のログに出る。PR はエージェントが作るので、タイトルは、作る前に手元で `tooling/ci/check-pull-request-messages.ts` に通す(リポジトリ直下の `AGENTS.md`)。PR の本文は、どの検査も読まない。GitHub の画面で作ったコミットのメッセージは、CI が形を確かめるが、名前は探さない。どちらも書いた人が見る。本文を手元で探す仕組みは、足さないとユーザーが決めた。
- **レビューの回数の数え直し**:回数は、メインの checkout の結果のファイルから数える。結果のファイルを消すと回数が戻り、同じ名前のブランチを作り直すと、前のブランチの回数を引き継ぐ。どちらも普通の使い方では起きず、回数の上限は費用を抑えるための目安なので、受け入れる。
- **同じ観点のレビューの同時実行**:同じ結果のフォルダで、前回の結果が書かれる前に同じ観点を流すと、同じ回の番号を使い、prompt が上書きされる。結果と prompt に記録された SHA が食い違うことがある。結果を書いてから次の回を流せば起きず、回数の上限は費用を抑えるための目安なので、排他の仕組みを足す手間に見合わない。
- **レビューの一時フォルダ**:レビューの途中でスクリプトを止めると、書き出したコミットの中身が、OS の一時フォルダに残る。OS が片付けるので、受け入れる。
- **SHA を先に決めることのテスト**:スクリプト全体で、差分の判定から材料の書き出しまで、先に決めた同じ SHA の組を使うことは、テストで確かめていない。途中でブランチを進めて確かめる仕組みが要る。スクリプトが差分の判定と材料の書き出しで別々の組を使うようになると、モデルを選ぶ数秒の間に base が head を取り込んだとき、空の差分のレビューが1回実行され、回数を1回使う。この害に対して、仕組みを足す手間が見合わないので受け入れる。
- **外から来た PR のレビュー**:レビューするのは、このリポジトリでエージェントとユーザーが作ったブランチのコミットだけにしている。外から来た PR をレビューするなら、`.claude/` などの設定のフォルダを除いてから渡す。
- **別の名前で受け直した server の client**:`admin-module-location` は、`const client = api` のように受け直した client からの呼び出しを見ない。管理画面では、client を `useAppContext()` から分割代入で受けるか、`ApiClient` の型を付けた引数で受けるので、受け直す書き方は普通は現れない。値の流れまで追う手間に見合わない。
- **`@/` の、区切りを細工した import**:`no-cross-workspace-import` と `tooling/structure/` のテストは、`@/` の後ろの文字列をそのまま `src/` に足して行き先を決める。`@//preferences/…` のように `/` を重ねた指定は、ワークスペースの中を指すのに lint が外と見なして止める。`\` を区切りに使った指定は、Bun では外のファイルを指せるが、macOS の lint は診断を出さない。人が書かない形で、ルールは絶対パスの import も見ないので、直さない。
- **初めての push の後に増えた行**:pre-push は、ブランチを初めて push するときにだけ行数を確かめる。小さいうちに push したブランチを、後から大きくして PR を作ると、PR を作る前の上限(500行)では止まらない。push のたびに確かめるのは、やりすぎだとユーザーが判断した。800行を超えた分は CI が止め、500行は、PR を作る前に手元のコマンドで確かめる。
