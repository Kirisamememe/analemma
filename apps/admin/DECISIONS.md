# 決めたことと理由(管理画面)

デザインシステムの判断は `packages/ui/DECISIONS.md` にある。

## SPA にする

管理画面は検索エンジンに載せないので、SSR の利点が無い。Vite でビルドした静的ファイルにすれば、server から同じ origin で配信でき、Cookie と CORS の扱いも単純になる。

## 技術

| 役割           | 使うもの                                                     | 理由                                                                                                                                   |
| -------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| 描画           | React 19                                                     | ユーザーが決めた。                                                                                                                     |
| route          | TanStack Router                                              | path params と search params に型が付く。                                                                                              |
| server の状態  | TanStack Query                                               | 取得・再取得・送信中の状態を、画面ごとに書かずに済む。                                                                                 |
| ビルド         | Vite 8                                                       | SPA の静的ファイルを作るだけなら、設定が一番少ない。                                                                                   |
| memo 化        | React Compiler(`oxc-transform-react`)                        | ユーザーが決めた。理由は「React Compiler」。                                                                                           |
| 見た目         | Tailwind CSS v4 + tailwind-variants                          | 理由は `packages/ui/DECISIONS.md`。                                                                                                    |
| 部品の振る舞い | React Aria Components                                        | キーボードの操作・focus・ARIA を、部品ごとに自分で書かずに済む。shadcn/ui は使わない(ユーザーが決めた。見た目は自分たちの規則で持つ)。 |
| テストの DOM   | happy-dom(`@happy-dom/global-registrator`)と Testing Library | Bun の公式の案内にある組み合わせ。                                                                                                     |
| i18n           | i18next 27 + react-i18next                                   | ユーザーが決めた。理由は「i18n」。                                                                                                     |

## React Compiler

- 部品と hook の memo 化は、React Compiler に任せる(ユーザーが決めた)。handler や値を props に渡すたびに `useCallback`・`useMemo`・`memo` を手で書かなくても、関係の無い再レンダリングを減らせる。lint の React Compiler の診断(`tooling/DECISIONS.md` の「React の書き方をそろえるルール」)が、コンパイラの扱えない書き方を止める。
- ビルドには、Rust に移植したコンパイラ(`oxc-transform-react`)を、`@vitejs/plugin-react` の `compiler` の指定で入れる。
  - Babel の plugin(`babel-plugin-react-compiler` 1.0.0)は、`@babel/core` 8 の下では、props の分割代入に既定値を書いた部品と hook(`Button`・`Modal`・`Stack` など51ファイル)を、知らせずに変換しない。Rust に移植したコンパイラは、同じファイルを変換する。
  - コンパイラが変換を諦めたファイルは、ビルドでは知らされない。製品のコード(テストと `src/testing/` を除く `src/`)のどのファイルも、診断なしで変換できることを、テストで確かめる(`__tests__/react-compiler.test.ts`)。Storybook の設定(`apps/storybook/.storybook/`)は、アプリの `__tests__/react-compiler.test.ts` で確かめる(`apps/storybook/DECISIONS.md`)。コンパイラが扱えない書き方(`??=` などの論理代入)は、扱える書き方に直す。
  - 変換が速い(全ファイルで、1.7秒が0.2秒になる)。
  - `@vitejs/plugin-react` は、この指定を experimental としている。`oxc-transform-react` のバージョンは、plugin の peer の範囲に入るものに固定し、plugin を上げるときに一緒に上げる。変換の結果に食い違いが見つかったら、Babel の plugin に戻す(戻すのは、`vite.config.ts`・依存と、テストの前に読み込む plugin)。
- Storybook のアプリ(`apps/storybook`)は同じ Vite の設定を読むので、story も同じ変換を通る。Bun のテストは Vite を通らないので、テストの前に読み込む plugin(`packages/ui/test-setup/compile-react.ts`)が、製品のコードに同じコンパイラを通す。テストも、ブラウザで動くのと同じ、変換した後のコードを確かめる。変換していないコードを確かめると、コンパイラが memo 化して初めて起きる違い(ref の callback が呼び直されない、親からの再レンダリングが届かない)を検出できない。
- どこを再レンダリングしないかは、今までどおり設計で決め、「再レンダリングの期待」に書いてテストで守る。コンパイラは、state の置き場所や購読の範囲までは決めない。
- 手で書く memo 化(`useCallback`・`useMemo`・`memo`)は、まず書かない(ユーザーが決めた)。「再レンダリングの期待」や、関数の identity を確かめるテストを先に書き、テストが落ちたときにだけ、その境界に書く。テストは変換した後のコードを確かめるので、コンパイラだけで保てる境界かどうかは、テストで分かる。コンパイラの memo 化は、手で書くより粒度が粗いことがあり、保てない境界がある。今ある手書きのうち、外すとテストが落ちるのは、3つの境界(画像を選ぶ Dialog のタイル、送る画像を扱う関数の identity、転送率のリングとプレビュー)。今ある手書きは、そのまま残す(コンパイラは手で書いた memo 化を保つ)。TODO: 要らない手書きを削り、テストが守っていない境界にテストを足す(ユーザーが決めた。余裕のあるときに進める)。
- ref の callback が、再レンダリングのたびに呼び直されることに頼らない。コンパイラは inline の callback も memo 化するので、callback が読む値が変わらない再レンダリングでは、React は呼び直さない。

## import の別名

管理画面では `@/components/...` のように、`@/` を `src/` の起点として使う。離れたフォルダを参照する import でも、ファイルを移すたびに `../` の段数を直さずに済む。別名は `tsconfig.json`(テストを含め、Bun の型で検査する。Bun のテストもこの `paths` で解決する)と `tsconfig.app.json`(テストを除き、ブラウザ向けに検査する)の `paths` の両方に置き、どちらでも同じ import を書けるようにする(ユーザーが決めた)。デザインシステムは `@analemma/ui/...`(例:`@analemma/ui/primitives/button`)で import し、解決先は、同じ `paths` で `packages/ui/src/` に向ける(`packages/ui/DECISIONS.md` の「package に切り出す」)。

Vite は `resolve.tsconfigPaths` で `paths` を読み、本番のビルド・開発サーバー・head の script をまとめるビルドで同じ別名を解決する。Storybook のアプリは管理画面の Vite の設定から `resolve` を引き継ぎ、アプリの `tsconfig.json` の `paths` で、`@/` を管理画面の `src/` に、`@analemma/ui/` を ui の `src/` に向ける(`apps/storybook/DECISIONS.md`)。

## フォルダを指定する import

認証器の組み立てと型を使うコードは `@/features/auth/webauthn` から、ログアウトのボタン・hook・すべてのセッションからログアウトする欄を使うコードは `@/features/session` から、言語と配色の選択を使うコードは `@/features/preferences` から import する。フォルダの外で使うものを `index.ts` に明示しておくと、中のファイルの名前や分け方を変えても、呼び出し元を直さずに済む。フォルダの中のコードと、それぞれの実装を確かめるテストは、対象のファイルを直接 import する。

`App` と `createApp` は `src/app/` に置く。どちらも API・router・言語などを組み合わせるため、組み立てに関わるコードを同じ場所に置き、外からは `@/app` を使う。

## 複数の feature から使う部品

複数の feature から使う、管理画面に固有の部品は `src/components/` に置き、`@/components/...` から import する。タグを付け外しする欄(`TagEditor`)のように、管理画面の訳と contract の検査を持つ部品を、ラベルや検査を呼び出し元から受け取るデザインシステム(`packages/ui`)の部品と分ける。`components/` は features を import しない。利用する feature 同士が、部品を通じて依存し合わずに済む。

その部品だけの見た目(class を書く部品)は、`components/<名前>/ui/` に置く(ユーザーが決めた)。feature の `ui/` と同じ決まりで class を書ける。画像の一覧のタイルと行(`components/images/ui/`)は、配信用の画像・変換を待つ状態・選択のような、管理画面の画像の言葉でできていて、使うのも `components/images` だけなので、デザインシステム(`packages/ui`)には置かない。

## 一覧の先頭から追加する操作と選択肢行

- トークン・パスキー・タグ・ページモジュールの追加と画像ファイル選択は、管理画面の `DashedButton`(`src/components/actions/ui/dashed-button.tsx`)で `@analemma/ui/primitives/button` の `Button` を包み、破線枠の全幅ボタンにする。画面の幅やポインタ(マウスかタッチか)によらず最小高さを 48px(`min-h-12`)に統一し、説明文を添えるファイル選択など2行以上になるときは中身に合わせて伸ばす(ユーザーが決めた)。focus ring は枠の内側に描く。画像を追加する `Modal` では本文の先頭に置くので、枠の外側に描くと、上の辺が見出しの面に隠れる。トークン・パスキー・タグの一覧と並べ直せる一覧の中の行は `ActionListRow` で間隔(`gapX={4} gapY={2}`)をそろえ、タグ管理の普通のタグのように行自身をカードで囲むときだけ `ActionList` に `card`、`ActionListRow` に `framed` を付けて枠(`border`)をそろえる。
- Popover 内の選択肢行(`TagSuggestion`・`FilterAction`)も共通部品を増やさず管理画面側で `Button`(`tone="quiet"`)を直接包む。`TagSuggestion` は全幅で十分な押しやすさがあるため `pointer-coarse` の分岐を持たず一律 40px(`min-h-10`)にする(ユーザーが決めた)。
- 管理画面で専用ボタンを作るときは、既定では `Button` を包む。`Pressable` は、ナビの行やカード全体を押せる操作など、`Button` の枠線・配置・押下時の沈み込みに収まらない構造部品で使う。
- **操作のある行の一覧**(`ActionList`。`src/components/action-list/ui/`):`ul` で描くときだけ `role="list"` を付ける。Tailwind の Preflight が `ul` の `list-style` を消すので、Safari の VoiceOver は `role` の無い `ul` を一覧として読まない。`as="div"` のときは、一覧ではなく箱なので付けない。`ul` は暗黙の `list` の role を持つので、Testing Library の `getByRole("list")` は `role` の有無を区別できず、テストでは確かめない。

## 画面の見出し(`PageHeader`)

- `PageHeader`(`src/components/page-header/ui/`)は、画面の名前をひと目で読めるように、`page-header` の文字で表示する。画像詳細や画像追加 Dialog の見出しも使う `page` と役割を分けることで、ページ見出しだけを24px・行高28pxにできる。見出しの上に余白を設けず、補足文との間を8px空ける。見出しと操作は上端にそろえ、見出しの位置は操作の有無で変えない。操作が `false`・`null` のときや補足が空のときは、その分の余白を取らない。

## 業務の知識を足す層

`packages/ui/` の部品は、値を props で受けるだけにし、管理画面の業務と、router・query・フォームなどのライブラリとのつなぎを知らない(ユーザーが決めた)。部品に業務の知識を足すときは、デザインシステムの部品のラッパーを、`packages/ui/` の外に置く。

- ラッパーを置くのは、足す処理があるときだけ。アプリのライブラリの状態や型につなぐ(フォーム・query・router)、API の形を読む、決まった文面を持つ、など。文字列を1つ渡せば済むもの(閉じるボタンの名前など)は、包まずに、呼ぶ側がデザインシステムの部品に props で渡す。
- 置き場所は、使う範囲で決める。1つの feature だけが使うなら、その feature に置く。複数の feature が使うなら `src/components/`、`routes/` だけが使うなら `src/routes/` に置く。
- デザインシステムの部品を直に使うことは止めない。知識を持ち込む場所だけが、ラッパーを通る。
- **行き先**:デザインシステムの `Link` は、行き先を文字列で受ける。route のパスを知っているのは `routes/` なので、`routes/` が型付きで作る。画面に直に書くリンクは `RouteLink`(`src/routes/navigation/`。TanStack Router の `createLink` で、`to` と `params` を route の型で受ける)を使い、値として下へ渡す行き先は `router.buildLocation(…).href` で作る。無い route と、`params` の書き漏れは、型検査で落ちる。features は、行き先を props で受け取り、デザインシステムの部品にそのまま渡す。`RouteLink` は、router が作った `href` だけをデザインシステムの `Link` に渡す。移る処理は、今までどおり `UiProvider` に渡した関数が受け持つ(router のクリックの処理は使わない)。

## ui/ と業務部品

`features/*/ui/`・`components/*/ui/` には、その feature の見た目を決める部品を置き、ui/ の外には、データと操作をつないで画面を組み立てる業務部品を置く(ユーザーが決めた)。

- 分けるのは、状態を持つかどうかではなく、何を知っているかと、見た目を書くか。開閉・hover・測った大きさのように ui/ の中で閉じた状態は、見た目の一部なので ui/ の部品が持つ。
- ui/ の部品は、props で受けた値と関数・訳・表示用の純粋な関数だけを使う。業務部品は query・フォーム・router・focus の受け渡しを扱い、見た目は部品の props で選ぶだけにして、class も `style` も書かない(lint で止まる)。見た目の調整と業務の処理が同じファイルに混ざると、どちらを直すときも、もう片方を読まなければならない。
- 置き場所は、class を書くかではなく、何を知っているかで決める。データにも操作のつなぎにも触れず、見た目を組み立てるだけの部品は、class を書かなくても ui/ に置く(ユーザーが決めた)。

## 確認の Dialog

取り消せない操作の前と、保存していない入力を残して画面を離れる前の確認は、`ConfirmDialog`(`src/components/confirm-dialog/ui/confirm-dialog.tsx`)で出す。見出し・説明・やめるボタン・確定のボタンの並びと、送っている間はどちらのボタンも押せず Escape でも閉じないことを、1か所で決める。画面ごとに手で組むと、同じ形を確認の数だけ書き写すことになり、どれかを直したときに残りと食い違う。

- 管理画面の訳を持つので `packages/ui` ではなく `components/` に置き、データにも操作のつなぎにも触れないので `ui/` に置く(「ui/ と業務部品」)。デザインシステムの `Dialog`・`Text`・`HStack`・`Button` だけで組み、class を書かない。
- 「キャンセル」と送信中の文言は、部品が持つ決まった文面にする(訳のキーは `ui.cancel`・`ui.pending`)。画面を離れる前の確認のように、やめると今の画面に残ることを伝える文言(「編集を続ける」など)が要るときだけ、呼ぶ側が `cancelLabel` で替える。確定のボタンの文言は、操作ごとに起きることが違う(「削除」「取り消す」など)ので、呼ぶ側が渡す。
- 確定のボタンの見た目は、取り消せない操作が多いので既定を `danger` にし、呼ぶ側が `primary`・`secondary` に替えられる。
- やめるボタンと、Escape や backdrop の押下で閉じたときの両方で、同じ `onCancel` を呼ぶ。閉じ方によって、失敗の Toast を閉じ忘れるような違いを出さない。
- 説明を渡したときは、説明の文を Dialog の説明(`aria-describedby`)につなぐ。
- 送る前に失敗の Toast を閉じる処理と、開き直したときに中身を作り直す `key` は、操作ごとに違うので呼ぶ側に残す。

## hook・純粋な関数・server の API を呼ぶ処理の置き場所

`features/`・`components/` と `packages/ui/` では、ファイルを役割ごとのフォルダに分ける(ユーザーが決めた。`project/admin-module-location` で止まる)。部品と、それと一緒に変わる処理を同じ場所からたどれ、フォルダの名前で、React なしでテストできるものと server を呼ぶものが分かる。

- hook は、使う部品に近い `hooks/` に置く。
- 純粋な関数(値の検証・変換・知らせの選び分けなど)は、使う部品に近い `logic/` に置く。
- server の API を呼ぶ処理(読み込み・書き込み・query のキー)は、feature の中の、使う部品に近い `queries/` に置く。feature の中の複数の部品が使うときだけ、どの部品からも近い `queries/` に上げる。複数の feature が使う再認証・画像一覧の読み込み・記事一覧の読み込みなどは、`src/queries/` に置く。
- 純粋な関数でも server の API を呼ぶ処理でもない `.ts`(ログインの gate・WebAuthn のブラウザでの処理・ページモジュールの repeat の要素に ID を振ってフォームの最初の値を作る処理・欄までスクロールして focus を移す処理)は、今の場所に置き、lint の設定の `effectfulModules` に足す。いずれも、呼び出しをまたいで状態を持つか、ブラウザの API を呼ぶか、渡された関数で外に書き込むか、`crypto.randomUUID()` で ID を作るので、同じ入力に同じ値を返すとは限らない。`logic/` に入れると、純粋な関数だけを置く約束が崩れる。
- `src/queries/` を足すと `src/` の中身が10件を超えるので、React を描き始める入口(`main.tsx`)を `src/app/` に移した。`App` と `createApp` と同じく、組み立てに関わるコードを `src/app/` にまとめる(「フォルダを指定する import」)。

## route はコードで定義する

TanStack Router の、ファイルから route を作る仕組み(`routeTree.gen.ts` を生成する plugin)は使わず、`src/app/router.ts` で `createRoute` を組む。

- 生成するファイルは、整形・lint・用語集の検査から外す設定が要り、生成し忘れると型が古いまま残る。
- ファイルの名前に `__root.tsx`・`$id.tsx`・`_layout.tsx` のような形を求めるので、kebab-case の検査とぶつかり、route が増えると1つのフォルダに10件を超えて並ぶ。
- route の型(`Link` の `to` など)は、コードで組んでも同じように付く。型を登録する `declare module` の `interface Register` は、宣言のマージでしか書けないので、`consistent-type-definitions` を、そのファイルで外している(ルールを外すファイルの一覧)。
- 一覧の URL の search は、記事と画像で同じ形なので、タグ・一致条件・状態を1つの関数(`src/routes/logic/list-search.ts` の `readListSearch`)で読む。一覧ごとに違う状態の定義は引数で受け取り、並び順は一覧の側で読む。絞り込みの部品(`src/components/list-filters/`)は、URL を持たない画像を選ぶ Dialog でも使うので、URL の読み方を入れない。

## code splitting はしない

route ごとの `lazy(() => import(…))` は使わない。記事のエディタ(`@analemma/markdown-editor`)を入れた後も、全部を1つの bundle にし、最初に読み込むのを待ってもらう(ユーザーが決めた)。管理画面を使うのは管理者1人で、待つのは最初に開いたときと読み込み直したときだけのため(画面の行き来では待たない)。bundle の JS は、エディタを入れる前が約 1,870 KB(gzip で約 570 KB)、入れた後が約 2,320 KB(gzip で約 725 KB)。プレビューで本文を HTML に変換する部品(`@analemma/markdown-html`)を足すと、約 230 KB(gzip で約 60 KB)増え、約 2,630 KB(gzip で約 800 KB)になる。

## 対応するブラウザ

最新の Chrome と WebKit だけで動けばよい。古いブラウザには対応せず、Firefox にも必要以上に合わせない(ユーザーが決めた)。新しい CSS・HTML・JS の API は、出てから日が浅くても、UI/UX に役立つなら使う。

- Vite の `build.target` と `build.cssTarget` を `esnext` にし、古いブラウザのための書き換えをさせない(最初の描画の前に実行する script のビルドも同じ)。`modulePreload` の polyfill も入れない。
- Storybook の Vite にも、同じ対象を入れる(`apps/storybook/.storybook/adapt-vite-config.ts`。Storybook は `vite.config.ts` の `build` を `target` しか引き継がない)。

## 対応する最小幅

対応する画面の最小幅は 360px とする(直下の `DECISIONS.md` の「対応する最小幅」)。`packages/ui/src/theme.css` で `body` に `min-width: 360px` を当て、360px 未満では横スクロールにする。360px 未満の画面幅向けの分岐は置かず、360px 以上の画面で内側の幅が狭くなる部品や、文字を拡大したときへの対応だけを持つ。

## 言語と配色を最初の描画の前に反映する

html の `lang` と `data-theme` は、React が描き始める前に、`index.html` の head の script で反映する。React の中で反映すると、利用者が OS と違う配色を選んでいたときに、最初の描画が OS の配色で出てから切り替わる。

- 反映する値は、`localStorage` に利用者が選んだ値があればそれ、無ければ言語はブラウザの言語の並びから選び、配色は OS に従う(`data-theme` を付けない)。決める関数(`src/preferences/resolve-preferences.ts`)は純粋関数にしてテストする。
- script は `src/preferences/boot.ts` を、`vite.config.ts` の plugin が、Vite の lib のビルドで1つの IIFE にまとめ、head に直接書き込む。TypeScript のまま書いてテストでき、`src/i18n/` と同じ言語の判定を使える。module の script は遅延実行される(defer と同じ)ので、最初の描画の前に実行するには、module でない script にする必要がある。
- 最初の描画の前に別のファイルを取りに行かずに済むよう、script は head に直接書き込む。server は起動時にビルド済みの `index.html` の、src の無い script の本文から hash を求め、CSP の `script-src` に含める。
- React は、html の `lang` を読み(`src/i18n/locales.ts` の `toLocale`)、i18next の `lng` に渡す。言語を決める出どころを、head の script の1か所にする。i18next の language detector は使わない。
- 言語の切り替えは i18next の `changeLanguage` で行い、画面を読み込み直さない。`languageChanged` の event で、html の `lang` と `localStorage` を同じ値にする(`src/preferences/sync-locale.ts`)。html の `lang` は、theme.css の `:lang()` による、言語ごとのフォントの切り替えに効く。`useTranslation` を使う部品は、切り替えのたびに再レンダリングされるので、React Aria Components の `I18nProvider`(`UiProvider`)にも、i18next の今の言語が渡る。React Aria Components の辞書は、文字体系ではなく地域で分かれていて(`zh-CN`・`zh-TW`)、`zh-Hans` を渡すと、`zh-` で始まる辞書のうち、並びが先のものを使う。並びに頼らないよう、地域を付けた言語(`zh-CN` など)にして渡す。instance を作ったときの言語は `localStorage` に置かない。head の script がブラウザの言語から選んだ値なので、置くと、ブラウザの言語を変えても追従しなくなる。
- 本番のビルドの出力で、head の script がアプリの script より前にあることと、fake の `localStorage`・`navigator` の上で実行すると値を反映することを、テスト(`__tests__/vite-config.test.ts`)で確かめる。ビルドの出力そのものを実行するので、まとめ方を誤って module の構文が残れば落ちる。

## 言語と配色の切り替え

利用者は、ナビの下の段(ログアウトの上)で、言語と配色を切り替える。広い画面のナビと、狭い画面の引き出したナビの両方に置く。部品の形と見た目の理由は `src/components/shell/DECISIONS.md` の「ナビの選択(`NavSelect`)」にある。

- 言語の選択肢は、それぞれの言語で書いた名前(English・日本語・简体中文)にする。画面の言語が読めなくても、自分の言語を見つけられる。名前は、ブラウザの `Intl.DisplayNames` で、その言語自身の名前を引く(`src/i18n/locales.ts` の `localeName`)。訳に書くと、どの言語の訳にも同じ名前を写すことになり、言語を足すたびに3か所を直す。
- 言語は、i18next の `changeLanguage` で切り替える(`src/i18n/use-change-locale.ts`)。html の `lang` と `localStorage` は、今までどおり `syncLocale` がそろえる。features は i18next を直接 import できないので、hook で包む。
- 配色は「自動」(OS に従う)・ライト・ダークの3つ。「OS に合わせる」は長く、かえって分かりにくいので、「自動」にした(ユーザーが決めた)。
- 今の配色の出どころは、html の `data-theme` にする(`src/preferences/use-theme.ts`)。最初の描画の前に head の script が反映した値を、そのまま読める。`useSyncExternalStore` で読み、`MutationObserver` で `data-theme` の書き換えを追うので、広い画面と引き出したナビの2つの選択が、同じ値を出す。Storybook のツールバーが設定した配色も、そのまま出す。React の state に持つと、2つのナビの選択の値が食い違う。
- 選んだ配色は、html の `data-theme` に設定してから、`localStorage` に置く。設定する処理(`src/preferences/apply-theme.ts`)は、head の script と共有する。自動を選んだら `data-theme` を外し、`localStorage` には `system` を置く(置いていないときと同じく、OS に従う)。

## ブラウザの中の保存先

- 編集中の内容のように、ブラウザの中に残す値は、IndexedDB に置く。ライブラリは Dexie を使う(ユーザーが決めた)。
- `localStorage` にしない。本文は最大 30 万字で、1記事のバックアップが数百 KB になる。`localStorage` は1つの origin で約 5MB しかなく、言語と配色の設定と分け合う。書き込みが同期で、入力を止める。
- Dexie を import できるのは `src/local-store/` の中だけにする(lint で止まる)。保存先を差し替えるときに、直す場所を1つにする。features は `@/local-store/` の関数を通して使う。`openLocalDatabase` は Dexie の型を返さず、表を開く操作と DB を閉じる操作だけを持つ型(`LocalDatabase`)を返す。features が Dexie の振る舞いに頼らないため(「features の依存」)。
- DB は、管理画面を組み立てるとき(`src/app/main.tsx`)に1回だけ開き、`AppContext` の `localDatabase` で渡す。テストと Storybook で組み立てる管理画面(`createTestApp`)は、app ごとに新しい fake の IndexedDB で開く。story をまたいで、ブラウザの本物の IndexedDB に書きかけが残らないようにするため。story で前に残した値が要るときは、`AppPreview` の `seedLocalDatabase` で、画面が読む前に書き始める。
- DB の定義(名前・表・主キー・バージョン)は、`local-store/local-database.ts` の1か所に置く。Dexie は、1つの DB の表とバージョンをまとめて宣言する作りなので、表ごとに宣言を分けると食い違う。DB は管理画面で1回だけ開き、どの表もその接続を使う。
- `local-store/` は、記事のような中身の形を持たない。表に置く値の形は、使う側が表を開くとき(`LocalDatabase` の `table`)に渡す(ユーザーが決めた)。形は contract から作り、ブラウザのためだけに同じプロパティを書き直さない(ユーザーが決めた。二重管理になるため)。
- 表の行には、値と、書いた日時(`savedAt`)を置く。値は、書くときと読むときの両方で形を確かめる。形に合わない値は書かずに `Failed` を返し、後で読めない値を残さない。
- 書くときは、呼び出し側が最後に見た値の `savedAt`(無ければ null)を渡し、表の値の `savedAt` と違えば書かずに `Stale` を返す。読んでから書くまでを1つのトランザクションにし、間にほかのタブが書けないようにする。開いたまま放っておいたタブが、ほかのタブの値を上書きしないため。読めない値は、無いものとして扱う。読めない値が残っていても書けるようにし、形が変わった後に書けなくならないため。書いた日時は、表にある値の日時より必ず後にする(同じ1ミリ秒に続けて書いたときは1ミリ秒進める)。同じ日時を書くと、前の値を見たタブの書き込みを断れない。
- 保存・読み込み・削除の失敗は、throw せず、`Failed` の結果で返す。ローカルの失敗と通信の失敗を、画面が分けて出すため。
- 値の形が変わっても、前の形で書いた値は upgrade で直さない。読めない値は `Failed` で返し、IndexedDB からは消さない(ユーザーが決めた)。`local-store/` は中身の形を持たないので、値を直す upgrade を書く場所が無い。DB のバージョンを上げるのは、表や主キーを変えるときだけにする。

## Zod に検査のコードを作らせない

`src/app/main.tsx` の最初の import で `src/app/zod-config.ts` を読み込み、`z.config({ jitless: true })` にする(エージェントが決めた)。

- Zod 4 は、object のスキーマを作るときに `new Function` を使えるかを試し、使えれば、検査のコードを作って速くする。server が外部用のポートで管理画面を配るときの CSP は `unsafe-eval` を許さない(`apps/server/DECISIONS.md`)ので、この試行は失敗する。Zod は失敗を捕まえて、コードを作らずに検査するので、検査の結果は変わらないが、ブラウザは CSP の違反として console に出す。`jitless` にすると、Zod は試さない。管理画面が検査するのは、フォームの値やパスキーの応答のような小さな値なので、コードを作らなくても遅さは分からない。
- この試行はスキーマを作るときに行われるので、contract のスキーマを作る前に `jitless` を設定する。ES module は、import を書いた順に評価するので、`main.tsx` の最初の import にする。整形(oxfmt)の import の並べ替えは、副作用だけの import を動かさない(確かめた)。
- `jitless` を設定すると、その後に作ったスキーマの検査で `new Function` を使わないことを、テスト(`src/app/__tests__/zod-config.test.ts`)で確かめる。管理画面は、設定のために zod を直接の依存に持つ。

## i18n

- 画像の撮影日時は時差を含まない撮影地の日時なので、読み取りと表示の間だけ UTC として扱う。見る場所のタイムゾーンによって日付や時刻がずれるのを防ぐ。

`en`・`ja`・`zh-Hans` を、フェーズ1から持つ(ユーザーが決めた)。繁体字などを足すときは、`LOCALES` と `RESOURCES`(`src/i18n/resources.ts`)と、部品に渡す地域を付けた言語(`src/i18n/locales.ts` の `REGIONAL_LOCALES`)に足し、`messages/` にファイルを置くだけにする。

訳を引くのは、i18next 27 と react-i18next にする(ユーザーが決めた)。コードの生成も、訳を取りに行く通信も要らず、v27 からキーと引数に厳しく型が付き(`strictInterpolationChecks` が既定で有効)、複数形と fallback を扱える。公開サイトの i18n は、公開サイトを作るときに決める。

- 訳は言語ごとに1ファイルの TypeScript で書き、英語の訳(`en.ts`)は `as const` で書く。JSON を import すると、TypeScript が訳を `string` に広げるので、i18next の型が引数の名前を読めない。英語の訳を `CustomTypeOptions` の `resources` に登録し(`resources.ts`)、キーと引数の型の出どころにする。`strictKeyChecks` も有効にし、`t` に `defaultValue` を渡したときも、キーと引数を確かめる(既定では、`defaultValue` を渡すと確かめない)。訳に無いキーと引数の渡し忘れが型エラーになることは、`@ts-expect-error` を書いたテスト(`create-i18n.test.ts`)で確かめる。型の登録が外れると、`@ts-expect-error` の方が型検査で落ちる。ほかの言語は、英語のキーだけを持てる形(`Translation`)にし、訳していないキーは省ける。省けないと、キーを英語に足した時点で、ほかの言語を訳すまで型検査が通らない。
- 英語・日本語・簡体字中国語の辞書ファイルでは、コードの行数を制限するルールを外す。1言語につき1ファイルを保つと、同じキーの訳を辞書同士で照合しやすい。
- キーは `"notFound.title"` のような1段のキーにし、`keySeparator` と `nsSeparator` を、実行時と型の両方で `false` にする。`.` を入れ子の区切りとして読まないので、キーの一覧と型をそのまま比べられる。namespace は既定の1つだけを使う。
- 引数は i18next の既定の `{{name}}` で書く。全部の言語が英語と同じキーと同じ引数を持ち、空の訳を持たないことを、テスト(`src/i18n/__tests__/messages.test.ts`)で確かめる。型で省けても、check を通る前に訳がそろう。訳の中の `{` と `}` は、英字で始まる名前の引数 `{{name}}` にだけ使えることも確かめる。`{name}` のような書き損じは、i18next にも型にも引数と読まれず、そのまま画面に出る。
- 日本語と中国語の訳は、1文だけなら末尾に句点を付けず、2文以上なら最後の文にも付ける(ユーザーが決めた)。Toast・誤りの知らせ・説明の文も同じにする。文の役割で分けると、書くたびにどちらかを決めることになり、付けたり付けなかったりする。英語は文としてふつうにピリオドを付ける。画像の説明の入力例だけは、管理者が書く文章の見本なので、1文でも付ける。`src/i18n/__tests__/messages.test.ts` で確かめる。訳を2つ以上続けて出すときは、空白でつなぐと文の切れ目が分からないので、`joinSentences`(`src/i18n/join-sentences.ts`)で句点を足してつなぐ。
- 複数形は、`key_one`・`key_other` のキーに分け、`count` を渡す(i18next が `Intl.PluralRules` で選ぶ)。言語ごとに複数形の分け方(CLDR の plural category)が違う(日本語は `other` だけ)ので、複数形の訳を足すときは、キーを比べるテストを、その言語の分け方に合わせて直す。
- `fallbackLng` を英語にし、訳が無いキーと空の訳を英語で出す(v27 から、既定では fallback しない。空の訳を訳が無いとみなすのは v27 の既定)。訳しかけの開発の途中でも、画面が壊れない。
- `supportedLngs` に `LOCALES` を渡す。i18next は、対応していない tag を、言語の部分(`zh` など)が同じ、対応する言語に寄せ(`zh-TW` も `zh-Hans` になる)、それも無ければ英語にする。ブラウザの言語の並びから選ぶときの判定(下)とは違うので、`changeLanguage` には `LOCALES` の値だけを渡し、ブラウザの言語を渡さない。
- React が値を escape するので、i18next の escape は切る(`escapeValue: false`)。二重に escape すると、`&` が `&amp;` のまま画面に出る。
- 訳は bundle に入れ、instance を作るときに渡す。読み込みを待たないので、`init` と `changeLanguage` はその場で終わり、features の `useTranslate` と `src/routes/` の `useTranslation` が Suspense で止まらない。
- instance は、言語を受けて `createInstance` で作る(`src/i18n/create-i18n.ts`)。訳は instance ごとに `structuredClone` で複製して渡す。i18next は渡した object をそのまま store にし、`addResource` などで書き換えるので、複製しないと、ある instance(テストや story)で書き換えた訳が、ほかの instance に漏れる。i18next の既定の instance と `initReactI18next` は使わず、`I18nextProvider` で渡す(`App`)。テストや Storybook が、描くたびに別の言語の instance を作れる。`App` を通さずに部品だけを描くテストは、`src/testing/render-with-i18n.tsx` で、i18next の instance の下で描く。
- 日付と時刻は、i18next の formatting を使わず、`Intl.DateTimeFormat` の関数(`format-date-time.ts`)に、i18next の今の言語を渡して書く。書式(`dateStyle: medium`・`timeStyle: short`)は画面の決めごとで、言語ごとに変えない。formatting にすると、全部の言語の訳に `{{created, datetime(dateStyle: medium; timeStyle: short)}}` のような書式を写すことになり、API が返す ISO 8601 の文字列を `Date` に直す手間も要る。
- 英語の訳を `as const` で書くので、i18next や `useTranslation` から直接取る `t` の戻り値の型は、英語の訳の文字列のリテラルになる。実行時には今の言語の訳が返るため、`useTranslate` では戻り値の型を `string` にする。i18next の `t` の戻り値をテストで英語以外の文字列と比べるときは、`expect<string>` で `string` に広げる。
- features で引数を取らないキーを値として持つ型(知らせの訳のキーなど)は、`useTranslate` が返す `t(key)` にそのまま渡せる `MessageKey` にする。出どころは i18next の `ParseKeysWithoutVariables`。ただし、複数形の形(`key_one`・`key_other`)だけを持ち、どの形も引数を取らないキーも受け付ける。`count` を渡さずに引くと、訳ではなくキーがそのまま返る(`{{count}}` を含む形があれば、型エラーになる)。知らせに複数形を使うときは、`count` も渡せる形にする。
- ブラウザの言語の並びから選ぶときは、`Intl.Locale` の `maximize()` で言語と文字体系の組にしてから比べる。`zh-CN`・`zh-SG`・`zh` は `zh-Hans`、`ja-JP` は `ja` になる。`zh-TW`・`zh-HK` は文字体系が違う(繁体字)ので、`zh-Hans` に寄せず、並びの次の言語に進む。どれにも対応していなければ英語にする。
- `Intl.Locale` が読めない tag(`i-klingon` など。BCP 47 では正しくても、Intl が受け付けないものがある)は、飛ばして次の言語に進む。head の script の中で throw すると、言語と配色のどちらも反映されなくなる。
- 利用者が選んだ言語と配色は、`localStorage` の `analemma:locale`・`analemma:theme` に置く。server には送らない。管理者は1人で、端末ごとに違ってよい。

## React の effect

`useEffect`・`useLayoutEffect`・`useInsertionEffect` は、ほかの手段で書けない処理を、目的が分かる名前の hook にまとめ、その直下で使う。React の外と同期する処理を hook にまとめると、呼ぶ側から何と同期するかが分かり、どこで effect を使うかを hook の表で見られる。

effect でないと書けない処理は、次のとおり。

1. `window`・`document` のイベントを購読し、外すまで持ち続ける処理(キーボードの shortcut、`beforeunload`)
2. コンポーネントがマウントされている間の timer
3. DOM の要素に結びつかない外への接続(WebSocket・EventSource・BroadcastChannel)
4. React の外の状態のうち、`document.title` や html の属性のように、React が描かない DOM に値を書く処理
5. ブラウザが描く前の大きさの計測(`useLayoutEffect`)

それ以外は、次の手段で書く。

| 処理                               | 使う手段                                                    |
| ---------------------------------- | ----------------------------------------------------------- |
| DOM の要素に結びつく準備と後片付け | cleanup を返す ref callback                                 |
| 外の store の値の読み取り          | `useSyncExternalStore`                                      |
| props や state から計算できる値    | 描くときに計算する(memo 化は React Compiler に任せる)       |
| 操作がきっかけの処理               | event handler や mutation の `onSuccess`                    |
| 子の state を作り直す              | `key`                                                       |
| データの読み込み                   | 画面の中で TanStack Query を使う                            |
| 初期化                             | `main.tsx` か module の一番外                               |
| effect の中で最新の値を読む        | `useEffectEvent`                                            |
| URL の履歴を画面の値に合わせる     | Router の `Navigate`(登録用 URL の画面)                     |
| i18next の言語を props に合わせる  | 言語ごとに instance を `useMemo` で作る(Storybook の枠)     |
| 画面を離れる前の確認               | Router の `useBlocker`(`src/api/use-leave-confirmation.ts`) |

ref の callback に state や props を読ませ、その値が変わるたびに呼び直させる書き方は、名前の無い effect になるので使わない。ref の callback は、要素が付いたときと外れたときの処理だけに使う。ref を付けるためだけの、何も出さない要素も置かない。次の所は値が変わるたびに呼び直されるが、直すと、今より込み入るか、決めた動きが変わるので残す。新しく書くときの手本にはしない。

| 場所                                                               | 処理                                                       | 残す理由                                                                                                    |
| ------------------------------------------------------------------ | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `src/features/images/ui/viewer/image-viewer.tsx`                   | 画像が変わったら、情報の欄を一番上まで scroll する         | `key` で作り直すと、作り直さないことを確かめている欄まで作り直される                                        |
| `src/routes/images/use-image-list-position.ts`                     | 一覧に戻ったら、元の画像と scroll の位置へ戻す             | 無効になった一覧を取り直し終えるまで待ち、失敗や0件のときは別のボタンへ移す                                 |
| `src/components/list-filters/ui/filter-popover/filter-summary.tsx` | 条件が変わったら、描く前に幅を測ってアニメーションを始める | `useLayoutEffect` へ移すと、アニメーションの無いときも後から1回余分に描き、再レンダリングの期待を満たさない |

effect を使う hook の表は、次のとおり。

| hook                     | 置き場所                                                            | 処理                                                                                                 |
| ------------------------ | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `useImageDrop`           | `src/features/images/upload/hooks/use-image-drop.ts`                | (1) 画像一覧とその Dialog でブラウザからファイルのドロップを受け取り、一覧を離れたら購読を解除する   |
| `useHtmlPreferences`     | `apps/storybook/.storybook/use-html-preferences.ts`                 | (4) ブラウザが描く前に html の `lang` と `data-theme` を story の値に合わせる                        |
| `useLoadingAnnouncement` | `packages/ui/src/patterns/states/hooks/use-loading-announcement.ts` | (2) 空の通知欄を先に置き、150ms 続いた読み込みを伝える。欄が消えたら timer を止める。                |
| `useBarPassing`          | `src/components/shell/ui/page-bar/hooks/use-bar-passing.ts`         | (1) スクロールと画面の大きさの変化を購読し、画面の見出しが上部のバーの下に隠れたかをバーに知らせる。 |
| `useUploadStop`          | `src/features/images/upload/hooks/use-upload-stop.ts`               | (2) 画像の一覧を離れたら、残りの画像を送るのをやめ、server の受付が空くのを待つ timer を止める       |

表の hook は `tooling/lint/config/admin-overrides.ts` の `ADMIN_EFFECT_HOOKS` にも足す。表の hook の外には書かない。どうしても要るなら、目的の分かる名前の hook にして、表に足す。

## 開発のときの API

開発では、Vite の開発サーバー(`http://localhost:5173`)が、`/api/` と `/media/`(配信用の画像)で始まるパスを server の外部用のポート(`http://localhost:8787`)へ流す。

- ブラウザから見ると、管理画面と API は同じ origin になる。server は、`admin` と `auth` の procedure で、次を確かめる(`apps/server/DECISIONS.md` の「入口での防御」)。GET 以外では、Origin が `AUTH_ORIGIN` と完全に一致すること。GET も含め、`Sec-Fetch-Site` が `same-origin` であること(無いリクエストも断る)。Vite は Origin・`Sec-Fetch-Site`・Host をそのまま流し、server の `Set-Cookie` もそのまま返すので、server の `.env.example` の `AUTH_ORIGIN`(`http://localhost:5173`)のままで通る。`changeOrigin` は使わない。この振る舞いは、fake の server を立てたテスト(`__tests__/vite-config.test.ts`)で確かめる。
- 流すのは `/api/` と `/media/` で始まるパスだけにする(`^/(?:api|media)/`)。Vite は文字列のキーを前方一致で比べるので、`/api` と書くと `/api-guide` のような画面のパスまで server へ流れる。
- 開発サーバーの origin が `AUTH_ORIGIN` と食い違うと、すべてのログインが 403 になるので、`vite.config.ts` の origin と server の `.env.example` の `AUTH_ORIGIN` が同じことを、テストで確かめる。ポートが空いていなければ、別のポートに移らずに止まる(`strictPort`)。
- `127.0.0.1` で開くと、origin が `AUTH_ORIGIN` と食い違い、RP ID(`localhost`)ともずれるので、`localhost` で開く。
- 本番のビルドを確かめる `vite preview` も、開発サーバーと同じ origin(`http://localhost:5173`)とプロキシにする。preview は既定では別のポート(4173)で開くのに、開発のプロキシをそのまま引き継ぐ。origin が `AUTH_ORIGIN` と食い違うと POST は断られる一方、Cookie はポートを区別しないので、開発でログインした Cookie で GET は通ってしまう。2つは同時には動かせない。
- 公開 API とデプロイ用 API は、管理画面からは呼ばない。server は内部用のポートで受けるので、開発のプロキシからも届かない。

## server の API の呼び方

- 画像を送るときは、oRPC の client context に、その送信の進捗を受け取る関数を渡す。進捗を取得する場合だけ、認証の gate を通った後で XMLHttpRequest の upload progress を使う。oRPC が組み立てた FormData をそのまま送り、multipart の boundary は送信するブラウザに任せる。送信が100%に達しても画像の処理は続くため、API が応答するまで成功とは扱わない。

- server の API は、contract の型を付けた oRPC の client(`src/api/create-api-client.ts`)で、同じ origin の `/api` に、oRPC のプロトコルで呼ぶ。応答の型を手で書かない。
- server の状態は TanStack Query で持つ。query client(`src/api/create-query-client.ts`)は、取得と送信のどちらかがセッションの無いこと(`UNAUTHORIZED`)を返したら、持っている状態を消して、ログインの画面に、今のパスを持たせて移す。セッションの無い失敗は、やり直さない。
- 画面に focus が戻っても、取り直さない(`refetchOnWindowFocus: false`)。パスキーの操作は OS の画面を開くので、ログインの最中に focus が出入りし、取り直すと、ログインの最中にほかの管理用 API を呼ぶことになる(「server の認証に合わせること」)。
- server のデータ(取得と送信の結果)は、次の項目に挙げる閲覧用の画面を除いて、使う画面が無くなったらすぐに捨て、画面をまたいでメモリに持たない(ユーザーが決めた)。query client の既定の `gcTime` を 0 にし、取得の途中で使う画面が無くなったときも、query cache から取り除いて取得を取り消す。TanStack Query は、取得の途中のデータを捨てないので、前の値を持ったまま取り直している一覧を、開き直したときに前の値で描いてしまう。取り除くのは次の tick で、まだ使う画面が無いことを確かめてからにする。開発のときの React の StrictMode は、購読を外してすぐ付け直すので、すぐ取り除くと使っている取得を捨てる。編集と作成の画面・編集の Dialog は、古い内容を元に書き換えないよう、開くたびに取得する。パスキーとデプロイ用のトークンの一覧も、無効にしたものが使えるように見えないよう、開くたびに取得する。送った操作の応答に新しい値があるときは、`useApiCache` の `replace` で、送っている取得を中断してから差し替える。
- 閲覧用の画面(記事・下書き・ページモジュール・種類・画像・タグの一覧と、画像の詳細)のデータは、画面を離れてから15分残し、戻ったときにすぐ表示して、裏で取り直す(ユーザーが決めた)。一覧に戻るたびに読み込み中を出さないため。15分を過ぎたら読み込み中から始める。どの query を残すかは `src/app/view-data.ts` の1か所で決め、画面ごとに時間を書かない。ログアウトかセッション切れでは、すべて消す。
- 自分の変更をまだ反映していないデータは、画面を離れたら残さない(ユーザーが決めた)。変更した後は `refresh` で取り直しを始め、一覧に戻るまでに届けば新しい内容を、届かなければ読み込み中を出す。`src/api/create-query-client.ts` が、変更で無効になってから取り直せていない query を覚え、使う画面が無くなったら、取り直しを続けたまま値だけを捨てる。取り直しに失敗しただけの値は変更の前のものとは限らないので残し、失敗の状態だけを消す。TanStack Query は失敗したときも `isInvalidated` を立て、立っている間は次の `invalidateQueries` を知らせないので、変更によらない失敗では下ろす。
- 画像のタブにいる間に取得した一覧・枚数・絞り込みのタグ(画像での件数の順のもの)は、画像の詳細から戻っても取り直さない(ユーザーが決めた)。取り直すかは、画像のタブに入った時刻より後に取得したかで決める(`staleTime` の関数)。詳細を開いている間は `useRetainedData` で一覧とタグを使っている扱いにし、15分を過ぎても、変更で無効になっても残す。元の画像へ focus を戻せるようにするため。無効になった一覧は、戻ったときに裏で取り直す。枚数は、この扱いに入れない。残すと、詳細でタグを付け外しするか画像を消して戻ったときに、変える前の枚数と順のチップが一度出る。詳細での変更の後に裏で読み直し、間に合わなければ読み込み中を出す(使っている扱いにすると、裏では読み直せない)。ほかのタブから入り直したときは、最初のページだけを残して取り直す。続きまで残すと、入り直すたびに全ページを順に取り直す。
- 裏での取り直しに失敗したら、表示している内容を残し、取り直せなかったことと「もう一度試す」を出す(`src/components/states/refresh-failure-notice.tsx`)。古い内容のまま、新しいと思わせないため。画面を開いたまま置いたときや、ブラウザのタブに戻ったときは取り直さない(ユーザーが決めた)。通信がつながり直したときも取り直さない(`refetchOnReconnect: false`)。編集の画面で取り直すと、失敗したときに入力中のフォームが消えるため。
- `useApiCache` の `refresh` は、変更を受けた query を無効にしてから、表示中のものを取り直して待つ。残してある表示していない query も取り直すが、届くのは待たない。ほかの画面のための取り直しで、送った操作を送信中のままにしないため。`"active"` を渡すと、表示していないものは無効にするだけにする。画像の1枚ごとの操作で、残してある絞り込み済みの一覧をすべて取り直さないときと(枚数は、詳細で変えたときだけ、残してあるものも取り直す)、送信の前に変更の前の値だけを捨てるときに使う。
- 送信の失敗は、やり直さない。登録やログインを2回送ると、使い切った challenge で失敗する。
- TanStack Query が変化を知らせるタイミングは、microtask にする(`notifyManager.setScheduler(queueMicrotask)`)。既定は 0ms の timer で、キャッシュの更新を待ってから続ける処理(一覧を取り直してから Dialog を閉じる)が、一覧の再レンダリングより先に描かれうる。React Compiler が親からの再レンダリングを止めるので、一覧は、自分への知らせでしか再レンダリングしない。消した行が Dialog を閉じた後まで残ると、focus が、消える行に戻って失われる(パスキーの削除・デプロイ用のトークンの取り消し)。実際のブラウザでは、Dialog を閉じる animation の間に知らせが届くが、順序を timer に頼らない。
- 送信と取得は、オフラインでも保留せずに送り、失敗をその場で返す(`networkMode: "always"`)。TanStack Query の既定では、オフラインのときの送信を保留し、つながったときに確かめずに送る(すべてのセッションからのログアウトなどが、利用者の知らないうちに送られる。Codex のレビューで見つかった)。取得も保留すると、送信の後に一覧を取り直す処理が待ったままになり、送信が終わらない(Copilot のレビューで見つかった)。

## features の依存

features の重要な業務部品に、要らない外部依存を持ち込まない(ユーザーが決めた)。外部依存は、外のライブラリを指す。自作の package(`@analemma/`)は外部依存に数えない(ユーザーが決めた)。ライブラリを差し替えるときに調べて直す場所を限るために、外のライブラリへの依存を `src/i18n/`・`src/api/`・`src/local-store/` に集める。差し替えへの備えは、抽象化の層を増やすのではなく、依存の場所を限ることで担保する。

- 自作の package は、features から直に import する。lint は、package を1つずつ挙げずにまとめて通す(`tooling/DECISIONS.md` の「管理画面の feature の import」)。挙げた package だけを通すと、package を足したのに一覧を直し忘れたとき、業務のコードを `routes/` に置いて props で features に渡すことになり、置き場所と受け渡しが lint の都合で決まる。使える package は、管理画面の `package.json` に書いたものに限られる(直下の `DECISIONS.md` の「依存の入れ方」)。
- features に渡すのは、今使う操作と値に絞る。ライブラリの型を返したり、名前を変えて出し直したりすると、呼び出し側もライブラリの型や振る舞いに依存するため。
- query のキーと、server の API を呼ぶ操作の中身は features が持つ。複数の feature が使うもの(再認証と画像一覧の読み込み)は `src/queries/` に置く(「hook・純粋な関数・server の API を呼ぶ処理の置き場所」)。パスキーなど、feature 専用の hook を `src/api/` に置くと、feature のロジックを呼ぶために `src/api/` が features を import し、依存の向きが逆になる。`src/queries/reauthenticate.ts` は、認証器の型だけを `@/features/auth/webauthn` から `import type` する。型だけなので、実行時には features に依存しない。
- `callApi` は呼び出し側が扱う code だけを `Failed` で返し、ほかの失敗は元の error を throw する。セッション切れを表す `UNAUTHORIZED` を query client に届け、ログインの画面への移動を query client に任せるため。
- `useApiMutation` は、送信か送信後の処理が想定外の失敗で終わったら `onError` を呼ぶ。操作の失敗を、Dialog の中で送ったものも外で送ったものも、Toast で知らせるため。セッション切れ(`UNAUTHORIZED`)では呼ばない。query client がログインの画面に移すので、閉じるまで残る失敗の Toast を、ログインの画面に持ち越さない。
- `useApiMutation` は `send` の Promise が resolve したら `onSuccess` を呼ぶ。もう無いパスキーを操作したときの `NotFound` など、操作が断られた結果も `onSuccess` に渡り、その処理が完了すると `data` に入る。`send` や `onSuccess` が error で終わると `isError` が立つ。同じ操作を続けて送らせないよう、`onSuccess` の処理が終わるまで `isPending` を保つ。部品を作り直さずに対象だけが替わるときは、操作名と画像の ID を `mutationKey` にし、結果を送信時の対象に反映する。
- `mutate` の2つ目の引数に渡した `onSuccess`・`onError` は、送った部品が画面を離れるか、`key` が変わった後には呼ばない(TanStack Query の振る舞い)。Dialog を開くための読み込みのように、対象が替わったら結果が要らなくなる操作に使う。`useApiMutation` に渡した関数は、画面を離れた後も呼ぶので、保存の結果の知らせとキャッシュへの反映に使う。要らなくなったかを ref に覚え、ref の callback で消すと、名前の無い effect になる(「React の effect」)。
- `mutateAndWait` は、送信と送信後の処理が終わるまで待つ。フォームの `onSubmit` で待つと、その間は入力欄とボタンが止まる(`src/components/forms/DECISIONS.md` の「送信の途中の入力」)。失敗は `onError` が受け取るので、待つ側には reject しない。
- 取得に失敗したら、`useApiQuery` の `Failed` が返す `retry` で取り直す。TanStack Query は、データの無い取得を取り直すと pending に戻すが、前に失敗していたら(`errorUpdateCount`)、取り直している間も `Failed` を返し、`isRetrying` を立てる。`isRetrying` は、取得が終わるまで(`fetchStatus` が `idle` に戻るまで)立てる。TanStack Query は、画面が隠れている間の次の試行を一時停止し(`paused`)、その間は `isFetching` が false になるので、`isFetching` で見ると一時停止を失敗と取り違える。Loading に戻すと、読み込めなかった欄が「読み込んでいます」に替わり、押したボタンと送信中の表示が消える。取得結果を保持しない画面は、開き直すと読み込み中から始まる。
- 通常の取得では、再取得に失敗したときも `useApiQuery` が `Failed` を返す。前のデータを表示すると、再取得できたように見えるため。閲覧用の画面の一覧は、`src/app/view-data.ts` が query の既定の `meta` に付けた `LIST_META` を読み、失敗しても `Loaded` で前の値を返す。同じ一覧を複数の画面が読むので、読む側ごとに指定すると、片方だけ失敗の扱いが変わる。画像の詳細は、画像の画面と編集の画面の画像の欄とで扱いが違うので、`keepsDataOnRefreshError` で画面が決める。401 では、どちらも前の値を返さない。失敗したことは `useQueryFailure` で、知らせを出す部品だけが読む。
- `useApiQuery` は、取得中かどうか(`isFetching`)を読まない。TanStack Query は、読んだ値の変化だけを知らせるので、取得済みのデータを取り直して同じ内容が届いたときは、読む側を再レンダリングしない。送った操作の後の取り直しで、一覧や Dialog を巻き込まないため(`api/server-state/__tests__/use-api-query-refetch.test.ts`)。
- 一定の間隔での取り直しは、`useApiPolling`(`src/api/server-state/use-api-polling.ts`)で、結果を読む取得とは別のキーに分ける。この hook は結果を返さず、TanStack Query に何も知らせさせない(`notifyOnChangeProps: []`)ので、最初の応答・内容の変化・失敗のどれでも、呼ぶ側を再レンダリングしない。取得する関数が、変わった結果だけを、読む取得のキャッシュに当てる。同じキーで取り直すと、取り直しの失敗が読む取得の失敗になり、読む側は、取得済みの内容を出せているのに、取り直すたびに再レンダリングされ、読み込めなかった表示に替わる。失敗しても retry せず、次の取り直しを待つ。呼ぶ側が、読んだばかりのデータを `seed` に渡したら、同じ取得を続けて送らず、最初の取り直しを1回分の間隔だけ待つ(`api/server-state/__tests__/use-api-polling.test.ts`)。
- cursor で続きを読む一覧(画像)は、`useApiInfiniteQuery`(`src/api/server-state/use-api-infinite-query.ts`)で TanStack Query の infinite query を包む。features は TanStack Query を直に使えないため。最初の取得の失敗は `Failed` で返す。読んだページがあるときは画像を残し、全体の更新の失敗は `useQueryFailure`、続きの失敗は `next` で受け取る。その場で失敗した取得だけをやり直せる。取り直すときは、TanStack Query が、読み直したページから次の cursor を求め直すので、途中の画像が消えても、同じ画像が重複して出ない。一覧を取り直している間は続きの取得を待たせる。続きの取得が取り直しを中断すると、消した画像を含む古いページに続きが足される。
- 画面を離れる前の確認は、TanStack Router の `useBlocker` を `useLeaveConfirmation`(`src/api/use-leave-confirmation.ts`)で包む。features は確認が要るかを返す関数を渡し、確認の状態(`Idle`・`Asking`)と、離れる・残る操作だけを受け取る。管理画面の中の移動は管理画面の Dialog で確かめ、タブを閉じる・読み込み直すときはブラウザに確かめさせる。確認が要るかは移るときに関数を呼んで決め、state に持たないので、入力のたびに state を更新せず、effect も要らない。
- `useAppContext`(`src/api/app-context.ts`)は `useRouteContext` を使わず、`useRouter().options.context` から `{ api, authenticator, gate, localDatabase }` を取り出して `WeakMap` に保持して返す。`useRouteContext` の `select` は URL の search が変わるたびに新しいオブジェクトを返して呼び出し元の `memo` 部品を再レンダリングさせるため。`queryClient` などを除いた同じ参照を router ごとに保ちつつ、router が解放されると `WeakMap` のエントリーも解放される。`api`・`authenticator`・`gate`・`localDatabase` は router の組み立て時に固定とし、route の `beforeLoad` で差し替えない前提とする。
- この決まりは `src/features/` だけに適用する。route ごとの画面を置く `src/routes/` は、外のライブラリを直接 import してよい。

## ログインとセッション

- route を、ログインの前の画面(`/login`・`/enroll`)と、ログインした後の画面(ナビを持つ `signed-in` の下と、画像を大きく表示する `/images/$id`)に分ける。ログインした後の画面へ移るたびに、`admin.session.get` でセッションを確かめる。管理者は1人でリクエストの数が少なく、セッションが切れたことにもすぐ気づけるため。確かめる応答は待たずに画面を描き、確かめるのは query client の取得として裏で流す(「画面の遷移と読み込み」)。前の画面の取得が続いていても新しく確かめるため、セッション確認の query のキーは毎回変える。セッションが無ければ(401)、query client が状態を消し、ログインの画面に、今のパスを `redirect` に持たせて移る。移るときは、今の履歴をログインの画面で置き換える。足すと、「戻る」で、セッションの切れた画面に戻ってまたログインの画面へ送られ、前の画面にたどり着けない。ログインしていない人が URL で開くと、ログインの画面へ移るまでの間(普段は数十ミリ秒)、移動先の画面の枠が見える。初めての取得は server が 401 で断る。残してある閲覧用の画面のデータは、確認を待たずに表示し、通信できない間も参照できる。401 が届いたらキャッシュを消す(ユーザーと決めた)。ほかの端末ですべてのセッションからログアウトしたときは、確認の応答が届くまで、残してある一覧が見える。すでに端末に届いた内容なので、戻る操作の速さを優先する。
- ログインした後は、まだログインの画面にいるときだけ、`redirect` のパスに戻る(応答を待つ間に履歴でほかの画面へ移っていたら、そこから動かさない)。ログインの画面にいるかは、パスを比べずに、router が今の route として選んだかで確かめる。router は大文字と小文字を区別せず、末尾の `/` も受け付けるので、パスを比べると `/LOGIN` や `/login/` で食い違った(Copilot のレビューで見つかった)。登録用 URL の画面も同じ。管理画面の中の、ログインした後の画面のパス(`/` で始まり、`//`・`/\` で始まらず、ログインと登録用 URL の画面でないもの。大文字と小文字は区別しない。router が区別せずに照らし合わせるので)だけを受け付け、ほかは捨てる(外のサイトに移させない)。
- セッションが無いという応答(401)が、ログインの前の画面(`/login`・`/enroll`)を開いているときに届いたら(前の画面から遅れて届いた 401)、状態を消すだけで、ログインの画面には移らない。登録用 URL の画面から移ると、`redirect` に URL の `#` の後ろの token まで入り、URL の search params として server に届いてしまう(Codex のレビューで見つかった)。
- ログインと登録の流れ(`src/features/auth/queries/log-in.ts`・`enroll.ts`)は、server の API と認証器を受け取る関数にし、fake で単体テストする。server の失敗のうち、利用者に伝えるもの(期限切れ・登録されていないパスキーなど)は `_tag` の結果にし、origin の食い違いのような設定の誤りは throw する(失敗の Toast に「ログインできませんでした」と出る)。
- 認証器(`src/features/auth/webauthn/create-authenticator.ts`)は、server の options(base64url の JSON)を、そのままブラウザに渡し、ブラウザが返した資格情報の `toJSON()` の値を、contract の zod(`authenticationCredential`・`registrationCredential`)で読んで server に送る。JSON とブラウザの形のあいだの変換は、ブラウザの `PublicKeyCredential.parseRequestOptionsFromJSON()`・`parseCreationOptionsFromJSON()`・`toJSON()` に任せ、自前の base64url の変換を持たない。`toJSON()` の戻り値の型(ログインと登録の共用体で、`userHandle` は省略できる)は contract より広いので、contract の zod で、必須のプロパティと値の制約を実行時に確かめ、server に送る形にそろえる(`rawId` などの余分なプロパティは落とす)。形が合わなければ、zod の誤りを `cause` に付けて想定外の失敗として throw する。ブラウザの API を呼ぶつなぎ(`create-browser-web-authn.ts`)は、`navigator.credentials` の `get`・`create` と、JSON をパースする関数を受け取る関数にし、fake でテストする。`main.tsx` は、`navigator.credentials` の結果を `PublicKeyCredential` に狭めて渡すつなぎと、`PublicKeyCredential` の parse の関数(`parseRequestOptionsFromJSON` など)を渡すだけにする。キャンセル(`NotAllowedError`・`AbortError`、`AbortSignal.timeout()` で止めたときの `TimeoutError`)と、登録済みの認証器(`InvalidStateError`)は、想定内の結果として返す。
- **登録用 URL の形**:`{AUTH_ORIGIN}/enroll#{token}` に決めた(server のコマンドが出す形のまま)。
- 登録用 URL の画面は、開いたらすぐに token をメモリに移し、URL と履歴から `#` の後ろを消す(`<Navigate replace to="/enroll" />`)。登録の最中に履歴を移ってから成功の `replace` が走ると、移った先の履歴を書き換えてしまうので、成功したときは、登録の画面にいるときだけホームに移る。開き直すと token は無いので、コマンドで出し直す。開いたまま新しい登録用 URL を開いたときは(`#` の後ろだけが変わるので、ブラウザは読み込み直さない)、新しい token に替え、画面に残した前の登録の知らせ(`Notice`)を消す。期限切れの URL の後に出し直した URL を同じタブに貼ると、こうなる。
- パスキーの名前は、認証器でパスキーを作る前に、contract と同じスキーマ(`passkeyName`)で確かめ、入力欄に誤りを出す。作った後で server に名前を断られると、認証器に、ログインに使えないパスキーが残る。
- セッションを確かめる API が 401 以外で失敗しても(server が落ちているなど)、何も知らせず、画面は止めない。server が落ちていれば、各画面が読むデータ(ページモジュールやパスキーの一覧など)の取得も失敗するので、その欄(`ErrorState`)が読み込めなかったことを知らせ、その場で取り直せる。訳した知らせとやり直すボタンの画面(`SessionErrorPage`)は、ログインした後の画面で想定外の失敗が throw されたときに出す(router の既定の画面は英語で、やり直せない)。
- ログアウトしたら、持っている状態を消して、ログインの画面に移る。
- ナビは `signed-in` のレイアウトに置き、ログインした後の画面にだけ出す。セッションの確認の応答は待たずに描く。ナビの項目(行き先の route・文言・アイコン)は、どの画面があるかの知識なので、`routes/layout/app-navigation.tsx` に置き、行き先と今いる画面を router から作る(`buildLocation`・`useMatchRoute`)。`/` のリンクはホームを開いているときだけ、ほかのリンクは配下の画面を開いているときも、今いる画面として示す。ログアウトの送信状態は `AppNavigation` が1つだけ持ち、広い画面のナビと引き出したナビで共有する(drawer を開き直しても、続けて送れないように)。

## 画面の遷移と読み込み

- 画面を移るのを、通信で待たせない(ユーザーが決めた)。route の `beforeLoad`・`loader` で応答を待つと、待つ間は前の画面のまま何も出ず、固まって見える。前は移るたびにセッションの確認を待っていて、開発サーバーで CPU が重いと、ページモジュールの「編集」を押してからフォームが出るまで 0.7〜0.9 秒かかり、その間ずっと前の画面だった。データは画面の中で読み、待つ間は読み込み中の表示を出す。
- 画面を移る間と、移った先の画面がまだデータの無い取得を待つ間は、画面の上端に帯(`NavigationProgress`)を流す。データのある取得の取り直しは数えない(`useIsLoadingFirstData`)。`RootLayout` に置き、ログインの前と後で同じ形にする。帯の状態は小さな部品(`RouteProgress`)が読み、状態が変わっても画面全体を再レンダリングしない。
- 画面の中身は、移り終えた画面のパスが変わるたびに、下から浮かび上がらせる(`PageTransition`。`AppShell` が中で使う。ナビの無いレイアウトも、同じ部品で包めば同じ動きになる)。URL は移り始めたときに替わるので、パスは router が選んだ最後の match から取る。パスをキーにして中身を作り直すので、同じ route でもパスが変われば state を捨てる(ページモジュールの A から B へ移るときなど)。search params だけが変わるときは作り直さない(種類を選んだ作成の画面が、選んだことを覚えていられる)。画像のビューアは画像を送っても一覧へのリンクと上部のバーを保つため、画面の枠にはパスのキーを渡さない。
- 読み込み中は、画面ごとの文ではなく、中身の形に合わせた skeleton(`LoadingState`)を、どの画面でも出す(ユーザーが決めた)。前は「ページモジュールを読み込んでいます。」のような文を画面ごとに出していて、読み込み中の見せ方が足りなかった。1つの取得を出し分けるだけの欄は、`QueryContent`(`src/components/`)で、読み込み中の skeleton・読み込めなかった欄・中身のどれかを出す。取得の結果で画面の見出しや操作まで替わる場合(ページモジュールの作成)と、取得を組み合わせる場合(ページモジュールの一覧・編集)は、同じ部品を画面に合わせて並べる。
- 読み込みの途中で、読み込み中の表示を作り直さない。読み込み中の欄は 150ms 経ってから浮かび上がるので、作り直すと、skeleton が一度消えてから出直す。続けて読む取得は、最後まで同じ欄を出し続ける(編集の画面。`src/features/page-modules/DECISIONS.md`)。

## パスキーとセッションの管理

- 画面は `/security`(セキュリティ)。パスキーの一覧と、追加・名前の変更・削除の操作と、すべてのセッションからのログアウトを置く。
- 追加と削除では、操作の前に再認証をする(`src/queries/reauthenticate.ts`)。追加では、再認証の後に新しいパスキーを作り、2つの資格情報を一緒に送る。再認証の資格情報は、server が1回で使い切るので、1つの再認証で1回だけ操作できる。名前の変更と、すべてのセッションからのログアウトには求めない(server の決まり)。
- 削除と、すべてのセッションからのログアウトは、取り消せないので、確認の Dialog を出してから送る。追加と名前の変更でも、入力のために Dialog を使う。
- パスキーの追加・名前の変更・削除が成功したら、Dialog を閉じて `success` の Toast を出す。成功を判定した Dialog が、訳した文を Toast に渡すので、パスキーの欄(`PasskeysSection`)に知らせの state や props は要らない。次の Dialog を開いても、表示中の Toast は残る。
- 失敗(再認証できない・最後のパスキー・もう無いパスキーなど)は、Dialog を開いたまま、失敗の Toast で知らせる(「知らせの出し分け」)。再認証をキャンセルしたときは知らせない。
- パスキーの3つの Dialog は、閉じても取り除かず、`isOpen` で開け閉めする。名前の変更と削除の Dialog は、最初にパスキーを選んでから描き、閉じても最後に選んだパスキーを持つ。閉じるときに Dialog を取り除くと、React Aria Components が閉じる animation を描けない。開くたびに React の `key` を変えて、送信の結果と入力を初期化する。
- server の応答が返ったら、成功でも失敗でも一覧を取り直す(キャンセルしたときは操作を送らないので、取り直さない)。再認証に使ったパスキーの最後に使った日時は、操作が断られても書き換わる。取り直す前に、送っている一覧の取得を中断する(`cancelQueries`)。最初の取得が操作より前の一覧を読んで遅れて届くと、取り直しがその取得を使い回し、追加したパスキーが一覧に出なかった。
- 名前の変更・削除の Dialog を閉じたとき、そのパスキーが一覧から消えていたら(削除した・ほかのブラウザで削除されていた・一覧を読み込めずに知らせに替わった)、消えた行の操作の代わりに「パスキーを追加」に focus を移す。Dialog は閉じると開いたボタンに focus を戻すが、そのボタンは行ごと消えている。パスキーの欄を `FocusScope` で包み、戻す先が消えていれば、React Aria Components がこの範囲の最初の要素(「パスキーを追加」)に focus を移すのに任せる。行が消えたかを、閉じ終えたときの DOM で React Aria Components が決めるので、一覧の取得の状態を読み直して調べずに済む。
- パスキーの追加では、新しいパスキーを作る時間を、再認証の challenge が切れる時刻の手前までに絞り、残りが30秒より少なければ、作らずに期限切れとして返す。WebAuthn の `timeout` はブラウザが変えてよい目安なので、`AbortSignal` でもその時刻に作るのを止め、止めたときは期限切れとして返す。再認証と登録の challenge はそれぞれ5分で切れるので、再認証に時間をかけると、パスキーを作れても server が再認証の期限切れで断り、認証器に使えないパスキーが残る。
- パスキーの名前は、ログインの前の登録と同じく、contract の `passkeyName` で、作る前に確かめる。登録・追加・名前の変更の入力欄には、contract(`passkeyName`)から取る文字数の上限のガイドを添える。
- パスキーを削除すると、server は今のセッションのほかをすべてログアウトさせるので、そのことも知らせる。

## 知らせの出し分け

操作の結果と画面の状態を、知らせの置き場所で分ける(ユーザーが決めた)。誤りは、ブラウザで確かめた入力の誤りと、server の応答で分かる誤りで出し方を変える(ユーザーが決めた)。

- 入力の誤り(送るときに validator が見つけるもの)は、入力欄に出す。送信の検証で止めたら、最初の誤りの欄を見える位置まで scroll して focus を移す(`src/components/forms/DECISIONS.md` の「送信の検証で止めたときの focus」)。どこを直すかは、欄の場所で分かるので、Toast は出さない。
- server の応答で分かる誤り(通信の失敗・再認証の失敗・もう無い対象・slug の重複・中身の issue など)は、失敗の Toast(`danger`)で知らせる。server が欄を名指す誤り(slug の重複など)は、Toast に加えて、その欄も誤りの状態にし、どこを直せばよいかを欄でも示す。
- Dialog の中で送った操作の失敗も、Toast で知らせ、Dialog は開いたままにする。画面の上で送った操作の失敗と、出し方をそろえる。送り直せるように、Dialog は閉じない。
- 失敗の Toast は、各呼び出し元で直接文字列またはテンプレートリテラルの `id` を付けて `useToast` で出し、同じ操作を送り直すときと、その Dialog を閉じるときに `close(id)` で閉じる。閉じないと、送り直して成功したとき、失敗と成功の Toast が並ぶ。Dialog の中で送った操作の失敗は、Dialog を閉じれば用が済む。引き出したナビからのログアウトに失敗したときも、広い画面と同じく Toast で知らせ、送り直すときは送信中の間に古い失敗が残らないよう前の失敗の Toast を閉じる。
- 別のパスへ移ったら、前の画面の失敗の Toast を自動で閉じる。削除後の遷移などで見せたい成功の Toast は残す。search params だけが変わったときは閉じない。ただし、ページモジュールの種類を選ぶ画面と、選んだ後の作成の画面は、`kind` だけが違う別の画面なので閉じる。`useEffect` は使わず、router の遷移後の処理に集約する。`router.subscribe("onResolved", ...)` で正規化後のパス(`normalizePathname`)を比べ、替わったときに `toastStore.controller.closeAll({ tone: "danger" })` を呼ぶ。
- `toastStore` は、`createApp`(`src/app/router.ts`)が `createToastStore()` で作り、`RouterContext` 経由で `RootLayout`(`useRouter().options.context.toastStore`)から `UiProvider` へ渡す。`RouterContext` に置くのは、router の購読と `UiProvider` で同じ store を共有するためだけで、画面や feature からは `useToast()` のみを使う。
- 失敗の Toast の `id` は、対象を切り替えられるかで付け方を分ける。対象を切り替えられる画面上の操作(記事・画像・ページモジュールなど)では、前の対象の失敗が遅れて届いても今の対象の Toast を閉じないよう、また別画面から戻って送り直しても同じ対象の失敗を閉じられるよう、対象 ID を含める。一方、同時に1つしか開かず閉じるときに `close(id)` で消す Dialog 内の操作(パスキーの追加・削除・名前変更、タグの編集、デプロイ用のトークンの発行・無効化など)は固定 ID とする。全 feature を 1 ファイルに結合させないため ID の一覧を共有ファイルで持たず、別ファイル同士の ID やプレフィックスが衝突しないことを管理画面全体の構造検査(`tooling/structure/admin/toast-ids.ts`)で確かめる。
- 再認証をキャンセルしたときは、何も知らせない。利用者が自分で OS の画面を閉じたもので、Dialog は送る前のまま開いている。Toast には `success` と `danger` しかなく、キャンセルは失敗ではない。
- タグの固定と固定タグの並べ替えでは成功の Toast を出さない(`src/features/tags/DECISIONS.md`)。ほかの操作の成功は、ページモジュールの公開の切り替えも含めて Toast で知らせる。
- 画面の状態は、その場の `Notice` で知らせる。もう無いページや種類のように、直すか見直すまで続くもの。
- 読み込めなかったことは、中身の代わりに読み込めなかった欄(`ErrorState`)を出し、その中で取り直せるようにする(ユーザーが決めた)。`Notice` の1行では、次にすることも、取り直す手段も無かった。一覧の上のタグの列のように一行しか無い場所では、その高さに収めた一行(`TagRailError`)を出し、同じく、その中で取り直せるようにする(`src/components/list-filters/DECISIONS.md` の「タグの列を読み込めなかったとき」)。
- 押したボタンだけにかかわる結果(トークンのコピー)は、ボタンの文言とアイコンで返す(`src/features/deploy-tokens/DECISIONS.md`)。
- ログインと登録用 URL の画面の結果は、中身で分ける。押し直しても変わらない、画面の状態を表すもの(URL に token が無い・登録用 URL が使えない・その認証器はもう登録済み)は、画面の `Notice` に残す。直すには登録用 URL を出し直すか、ログインの画面へ移る必要があり、そのことを画面に残しておく。押し直せば済む、操作の一時的な結果(server がログインや登録を断った・登録されていないパスキー・時間切れ・通信の失敗)は、ほかの操作と同じく失敗の Toast で知らせ、押し直すときに閉じる。利用者が自分で閉じたキャンセルは、Dialog と同じく何も知らせない。

## `.ts` と `.tsx`

`.tsx` は、JSX の要素か fragment を書くファイルだけにする(ユーザーが決めた。`project/require-jsx-in-tsx` で止まる)。JSX を書かない hook・context・router の組み立て・テスト・story は `.ts` に置く。

- 拡張子で、マークアップを持つファイルかどうかが分かる。JSX の無い `.tsx` は、hook や組み立ての関数を、部品のファイルのように見せる。
- `.tsx` では、generic な arrow function の型引数を JSX と読み分けるために、`<Value,>` のように `,` を足す必要がある。
- ロジックを React なしでテストできるように、React の値を import できる `.ts` を次の2つに限る(ユーザーが決めた。`project/no-react-in-logic` で止まる)。型だけの `import type` は、どの `.ts` でもよい。
  - hook のファイル:名前が `use-` で始まり、export する関数が、名前が `use` で始まる1つだけ。
  - context のファイル:名前が `-context.ts` で終わり、`createContext` の結果(1つ以上)と型だけを export する。context を読む hook は、hook のファイルに分ける(`hooks/use-toast.ts`)。
- 前は `.ts` から React を一切 import させなかった。そのため、hook と context が `.tsx` に置かれ、JSX の無い `.tsx` を生んでいた。
- `src/` の hook のファイルにも、関数を export する `.ts` と同じく、隣のテストを求める(`project/require-sibling-test`)。Storybook のアプリの `.storybook/` の `useHtmlPreferences` は、全部の story を描くテスト(`apps/storybook/src/__tests__/stories.test.tsx`)で確かめる(`tooling/DECISIONS.md` の `require-sibling-test`)。hook が呼び出し側に約束する振る舞い(`useToast` は Provider の外で呼ぶと throw する、`useLogOut` はログアウトを送ってログインの画面へ移る、など)を、`renderHook` で確かめる。テストのファイルの拡張子も JSX の有無で決まるので、`.test.ts` と `.test.tsx` のどちらでも数える。

## テスト

マークアップの作りをなぞるだけのテストは書かない。実装をなぞるテストは、実装を変えるたびに直すだけで、何も守らない。

- ロジックはできる限りマークアップから分けて `.ts` に置き、テストを必ず書く。hook にもテストを書く(「`.ts` と `.tsx`」)。
- ロジックに切り出しにくい出し分けは、コンポーネントのテストで確かめる。要素は role・label・text など利用者に見えるもので探し、利用者に見える結果を確かめる。test id、DOM のたどり方、クラス名、スナップショットのように、マークアップの作りに依存する探し方と確かめ方は使わない。
- コンポーネントには、lint でテストを求めない(求めるのは、関数を export する `.ts` と hook)。出し分けのある部品にテストを求めると、lint を通すためだけのテストが書かれる。飾りのように、利用者に見える違いの無い出し分けには、テストを書かない。
- **渡した中身が出ることだけを確かめるテストは書かない**(ユーザーが決めた):タイトル・説明・ボタン・`href`・`ref` などを渡し、それがそのまま出ることだけを確かめるテスト。決まった文言が出ることだけを確かめるテストも同じ。
- **部品が決めることは、テストで確かめる**:タイトルが無ければ「無題」と出す、空の補足は出さない、など。迷ったら、部品の中に条件・変換・既定の値があるかで決める。
- この2つは lint では見分けられないので、セルフレビューと、レビューのビジネスロジックの観点で見る。
- 管理画面の `src/` のテストは、リポジトリの直下の `bun test` から外し(直下の `bunfig.toml`)、`apps/admin` で別に流す(`apps/admin/bunfig.toml` の `root` を `src` にする)。DOM(happy-dom)を用意する preload を、画面のコードのテストにだけ掛けるため。happy-dom は `fetch`・`Request`・`Response`・`setTimeout` などのグローバルを置き換えるので、直下で掛けると server のテストまで happy-dom の上で流れる。`bunfig.toml` は、`bun test` を流すフォルダのものだけが読まれる(手元で確かめた)。
- **テストのファイルを4つのプロセスに分けて流す**(ユーザーが決めた):画面のテストの時間は、CPU を使う時間より、画像の変換の取り直し(2秒)などのタイマーを待つ時間が長いので、並列に流すと縮む。`--no-isolate` を付け、プロセスの中では、読み込んだモジュールをファイルの間で使い回す。付けないと、ファイルごとに React などを読み込み直し、CPU の時間が3倍あまりに、全体の時間が2倍近くになる。プロセスの数をコア数に合わせず4つに決めるのは、10に増やしても6秒ほどしか縮まず、CPU を3割あまり多く使って、同じマシンのほかのセッションを遅くするため。どのファイルが同じプロセスで流れるかは毎回変わるので、テストは、ほかのファイルが残した状態に頼らない。
- **取得のやり直しを、テストと story では待たない**(ユーザーが決めた):query client は、失敗した取得を2回までやり直し、TanStack Query の既定で1秒と2秒待つ。テストの多くは失敗の表示を確かめるので、失敗した取得1回ごとに3秒待っていた。`create-test-app.ts` で、待ち時間(`retryDelay`)だけを0にする。やり直す回数は本番と同じなので、回数を確かめるテストはそのまま効く。画像の変換の取り直しの間隔は変えない。短くしても、分けて流した全体では2秒ほどしか縮まず、間隔を外から渡すために製品のコードを変えることになるため。
- Vite の設定とビルドのテスト(`apps/admin/__tests__/`)は、直下の `bun test` で、DOM なしで流す。Vite は Node の `setTimeout` を前提にしていて(`unref()` を呼ぶ)、happy-dom の上では開発サーバーが起動しない。
- 画面のテストは、`src/testing/render-app.tsx` で、fake の server と fake の認証器につないだ管理画面の全体(router・query client・言語)を描く。パスキーの画面のテストには、パスキーとセッションの procedure を状態ごと真似る fake(`fake-routes/create-passkey-routes.ts`。1つの再認証で1回だけ操作できる・無いパスキーは `NOT_FOUND`・最後のパスキーは `LAST_PASSKEY`・ログアウト(今のセッションからでも、すべてのセッションからでも)した後は `UNAUTHORIZED`)と、決めた答えを返す fake の認証器(`create-fake-authenticator.ts`)を使う。client は本物を使う。画面・router・client のつなぎを、利用者に見える結果と、呼ばれた procedure の並びで確かめられる。fake の server は、ログイン(`create-sign-in-routes.ts`)と登録用 URL(`create-enrollment-routes.ts`)のものも `src/testing/fake-routes/` に置き、テストと画面の story で使い回す。router と query client の組み立ては `create-test-app.ts` にまとめ、テストの `render-app.tsx` と story の `app-preview.tsx` が使う。`src/testing/` は、テストと story だけが import できる(`tooling/structure/` のテストが止める)。
- fake の server は、`implement(contract)` で procedure ごとに handler を作り、応答を決めた procedure だけを `RPCHandler` に渡す。入力・出力・定義した失敗の code を contract から推論でき、contract 全体の handler を用意せずにテストできる。テストと story では、パスをキーにした応答を spread で組み合わせられる。成功は `{ output }`、contract に定義した失敗は `{ error }` を書けばよく、HTTP のステータスは contract の失敗の定義(`errorMap`)から決まる。失敗に値を添えるときは `data` を書く(`INVALID_CONTENT` の `issues` など)。`data` の形は、型では確かめず(`unknown`)、実行時に oRPC が contract で確かめる。形が合わなければ、定義していない失敗として client に届くので、テストで気づける。oRPC の失敗を作る関数(`errors`)は、`data` が必須の失敗では引数の型が合わないので使わない。`{ error: "INTERNAL_SERVER_ERROR", defined: false }` で定義していない失敗を返す。応答を決めていない procedure は、本物の server と同じくテキストの 404(`text/plain`)を返し、そのパスも `calls` に残す。
- ページモジュールの画面のテストと story には、ページモジュールと種類の procedure を状態ごと真似る fake(`fake-routes/create-page-module-routes.ts`)を使う。server の決まりのうち、slug の重複は `SLUG_TAKEN`、無い種類は `UNKNOWN_KIND`、定義に合わない中身は `INVALID_CONTENT`(contract の `toContentSchema` で確かめる)、無いページは `NOT_FOUND`、新しいページは非公開で作り、一覧は作った日時と ID の昇順に返す、更新は中身を丸ごと置き換え、slug・タイトル・中身が変わったときだけ `updatedAt` を進める、公開し直しても公開した日時を変えない、を真似る。同時のリクエストのような、テストで起こさない状況は作り込まない。セッションは確かめず、ログインした後の画面を開ける答えを返す。`replyNext` で次の1回の応答を決め、ほかで消えたページや増えたページは、`routes` の handler を直に呼んで作る。
- パスキーの状態を真似る fake の server では、入力の検証より先にセッションを確かめる。ログアウト後に不正な入力を送っても、本物の server と同じく `UNAUTHORIZED` を返す。テストが次の1回の応答を決めているときは、セッションや入力にかかわらず指定した応答を返し、出力は contract で検証する。次の応答の指定は入力の検証前に一度だけ取り出す。通常の handler ではセッションを再確認し、入力を検証している間にログアウトした場合は処理を行わない。別の関数で包むときは、`wrapFakeRoute` で指定した応答とセッションの確認を引き継ぎ、入力の検証より先に適用する。ログインと登録の fake は、成功の出力が contract を満たす場合だけセッションを成立させる。
- tsconfig を2つに分ける。`tsconfig.app.json` は、テストを除いた `src/` を、Bun の型なしで検査する(画面のコードが Bun の API の型を読めないように)。`tsconfig.json` は、テスト・`vite.config.ts`・`test-setup/` を含めて Bun の型で検査し、型付きの lint もこちらを使う。

## server の認証に合わせること

server の判断は `apps/server/src/features/auth/DECISIONS.md` にある。

- **送信中はボタンを無効にする**:パスキーの削除などを続けて送ると、先のリクエストで成功しても、後のリクエストが失敗を返すことがある(使い切った再認証の資格情報、消えたセッションなど)。server ではそろえないので、画面の表示と結果が食い違わないよう、送らせない。
- **ログインの最中に、ほかの管理用 API を呼ばない**:期限を延ばした応答と、ログインし直した応答が逆の順で届くと、新しい Cookie が古い token で上書きされうる。server では防がないので、ログインの最中に、期限を延ばしうるリクエストを送らない。管理画面では、gate(`src/features/auth/create-auth-gate.ts`)が守る。ログインと登録用 URL からの登録は、送っている管理用 API が終わるのを待ってから始め、その最中の管理用 API(`/api/admin/` へのリクエスト)は、終わるまで待ってから送る。ログインの画面で履歴を進めて、ログインした後の画面のセッションの確認が走っても、ログインを追い越さない(Codex のレビューで見つかった)。
- **登録用 URL の画面**:最初の登録と復旧は、server のコマンドが出す登録用 URL で行う。token を `#` の後ろに置くのは、server のアクセスログや Referer に残さないため。画面は、token を読んで options を取り、パスキーを作らせて登録する。

## server の CSP に合わせること

server が外部用のポートで管理画面を配るときの CSP(`apps/server/DECISIONS.md`)は、Storybook と Vite の開発サーバーには付かない。server がビルドを配ったときにだけ効くので、守ることをここに書く。

- **style 要素を足すライブラリには nonce を渡す**:CSP は、nonce の無い style 要素を止める。server は、応答ごとの nonce を `<meta name="csp-nonce">` に差し込むので、`src/features/articles/editor/logic/csp-nonce.ts` で読む。React Aria は、この meta を自分で読む。本文のエディタ(CodeMirror)は読まないので、エディタを開くとき(`src/features/articles/editor/open-markdown-editor.ts`)に渡す。渡さないと、エディタの見た目がすべて外れる。nonce が style 要素に付くことを、テスト(`src/features/articles/editor/__tests__/open-markdown-editor.test.ts`)で確かめる。
- **フォントや画像を data URL にしない**:CSP は、フォントを同じ origin、画像を同じ origin と blob URL に限るので、data URL は止まる。Vite は、既定では 4 KiB より小さいアセットを data URL にして埋め込み、Manrope の小さい subset(cyrillic-ext、約 2.5 KB)がこれに当たる。`build.assetsInlineLimit` を 0 にして、すべてのアセットをファイルとして出す。CSS に data URL が無いことを、テスト(`__tests__/vite-config.test.ts`)で確かめる。CodeMirror の theme には、タブを示す背景の data URL(`.cm-highlightTab`)が入っているが、空白を示す拡張(`highlightWhitespace`)を使わないので、読み込まれない。

## 再レンダリングの期待

- 再レンダリングが害になるのは、頻繁に変わる state(入力・進捗・pointer の動きなど)か、件数に比例して増える部品が、関係の無い範囲を巻き込むとき。小さな子孫を操作しただけで祖先や兄弟まで再レンダリングすると、件数が増えた画面で入力が遅れる。
- どこを巻き込まないかは設計で決まり、コードからは読み取れない。state を持つ feature・`components/` の部品・`routes/` の画面のフォルダごとに、頻繁に変わる state と、件数に比例して増える部品と、再レンダリングしない範囲を、この見出しの下に書く。フォルダに `DECISIONS.md` があればそこに、無ければこの文書に、フォルダのパスを添えて書く。state を持つかは、製品のコードが `useState`・`useReducer`・`useSyncExternalStore` を import しているかで決め、見出しがあるかを `tooling/structure/` のテストが確かめる。
- 書いた期待は、テストで守る。入口の部品を `Profiler` で包むと、操作した子孫の正当な再レンダリングも数えるので、再レンダリングしない範囲だけを `Profiler` で包むか、その部品や hook の呼び出しを数える。回数を決めて確かめると、React やライブラリの内部の変更で落ちるので、操作の前後で増えないことだけを確かめる。
- 頻繁に変わる state も、件数に比例して増える部品も無いフォルダには、無いことと理由だけを書き、テストを求めない。数件の一覧と Dialog の開閉だけの画面で再レンダリングを縛ると、`memo` や store が増えるだけになる。
- 期待が妥当か、state を足した変更がこの見出しとテストを見直したかは、テストでは止められないので、レビューのビジネスロジックの観点で見る。

`DECISIONS.md` を持たないフォルダの期待は、次のとおり。どれも、頻繁に変わる state も、件数に比例して増える部品も無い。

- `src/components/clipboard/`:state は、最後にコピーした結果だけ。押したときと、2秒後に戻すときに変わる。
- `src/features/passkeys/`:state は、開いている Dialog と、選んだパスキーだけ。Dialog を開け閉めしたときに変わり、一覧は数件。
- `src/features/session/`:state は、確認の Dialog の開閉だけ。
- `src/routes/auth/`:state は、登録用 URL から読んだ token だけ。URL の `#` の後ろが替わったときに変わる。
- `src/routes/page-modules/`:state は、種類を選んだかどうかだけ。選んだときに1度変わる。
- `src/routes/images/`:state は、表示している画像と、切り替えの向きと、前後の画像へのリンクだけ。画像を替えたときに変わる。

## 割り切ったこと

- **スリープの間の15分**:離れた画面のデータを捨てるタイマーは、端末がスリープしている間は進まないことがある。復帰してすぐ戻ると、15分より前の一覧を表示してから裏で取り直す。取り直しは必ず行うので、古い内容が残り続けることはない。
- **画像の詳細にいる間の変更**:タグの付け外しや公開状態の変更で、手元で合わせられない絞り込み済みの一覧は、詳細から戻ったときに変更の前の並びを表示してから裏で取り直す。読み込み中にすると、元の画像へ focus と scroll を戻せない。
- **secure context でない origin**:`main.tsx` は起動のときに `PublicKeyCredential` を読むので、`localhost` 以外の HTTP で開くと、描く前に止まる。管理画面は HTTPS と `localhost` でだけ使う(Codex のレビューで見つかった)。
- **開発のときの head の script**:開発サーバーは、HTML を返すたびに、head の script を Vite の lib のビルドでまとめ直す(数十ミリ秒)。まとめた結果を使い回すと、`src/preferences/boot.ts` と、それが読むファイルを直したときに開発サーバーを起動し直す必要がある。待ち時間が気になったら、依存が変わったときだけまとめ直す形にする。
- **`localStorage` が使えない設定**:head の script は、`localStorage` を読めないと(ストレージを切った設定など)throw し、言語と配色を反映せずに終わる。React は html の `lang` が無ければ英語にするので、画面は英語で出る。言語を切り替えたときも、`languageChanged` の event の中で `localStorage` に置けずに throw し、後に登録した listener(画面の再レンダリング)まで event が届かない。管理者が自分のブラウザで使うだけなので、受け入れる。
- **言語の切り替えのつなぎ**:`main.tsx` が `syncLocale` を呼ぶことは、テストで確かめていない(Codex のレビューで挙がった)。`main.tsx` は、ほかのつなぎ(認証の gate・認証器など)と同じく、入口として確かめない。`syncLocale` と、切り替えで画面の訳と React Aria Components が出す文言が変わることは、それぞれのテストで確かめている。
- **画面の外へ移る focus**:パスキーを削除して行が消えると、React Aria Components は「パスキーを追加」に focus を移すが、scroll はしない。パスキーが多く(幅 390px の画面で8個ほど、desktop で12個ほど)、一覧を下まで scroll して下の行を削除すると、focus は画面の外へ移る(Chrome と WebKit で確かめた)。次の Tab でブラウザが scroll して戻り、スクリーンリーダーは focus の先を読む。scroll させるには React Aria Components の内部の event に頼る必要があり、起きるのはパスキーが多いときだけなので受け入れる(ユーザーが決めた)。
- **ほかのタブの管理用 API**:ログインの最中に管理用 API を送らせない gate は、タブごとにある。ほかのタブが同じ時に管理用 API を送ると、その応答の `Set-Cookie`(期限を延ばした古い token、または切れたセッションを消す指示)が、ログインした応答の後に届き、新しい Cookie を上書きしうる。起きても、次の操作が 401 になってログインし直すだけで、管理者は1人で、ログインの最中にほかのタブを操作することは少ない。タブをまたいで止めるには、Web Locks API などで管理用 API を全部くるむ必要があり、手間に見合わないので受け入れる。
- **ログアウトを送っている間のほかの操作**:ナビのログアウトを送ってから応答が届くまでの間も、セキュリティ画面のパスキーの追加と、すべてのセッションからのログアウトを始められる。パスキーの追加で、OS の画面での再認証とパスキーの作成が終わった後にログアウトの応答が届くと、登録が 401 になり、認証器にログインに使えないパスキーが残る。すべてのセッションからのログアウトを確定した後に届くと、そのログアウトが 401 になり、ほかのセッションが残ったまま、知らせずにログインの画面に移る。ログアウトの応答は普段は数十ミリ秒で届き、その間にこれらの操作を進めることは、通信がひどく遅いときにしか起きないので受け入れる(ユーザーが決めた)。
- **押した要素が消えた後の focus**:再試行・続きの読み込み・削除・公開の切り替え・固定などで、押した要素が成功して消えると、focus は文書に戻る(Dialog を閉じたときに React Aria Components が移すものは除く)。代わりの要素へ focus を移す処理は書かない。消えたことを画面ごとに捕まえる副作用が要り、複雑さに見合うほど役に立たないため(ユーザーが決めた)。次に入力する場所が決まっているとき(送信で見つかった誤りの欄、本文のエディタに戻るとき、一覧の元の画像に戻るときなど)は移す。
- **画面を移ったときの focus**:引き出したナビのリンクで画面を移ると、閉じ終えた後の focus は開くボタンに戻る。広い画面のナビで移ると、focus はリンクに残る。どちらも、スクリーンリーダーには画面が移ったことが読まれない(見た目には影響しない)。画面を移るたびに見出しへ focus を移すか、画面の名前を読ませるかは、管理画面の全体の扱いとして別に決める(ユーザーが決めた)。
- **セッション切れ後に届くログアウトの失敗の Toast**:ログアウトの応答を待つ間にほかの画面でセッション切れが分かり、ログインの画面へ移った後にログアウトが 500 を返したとき、ログインの画面に失敗の Toast が出る。防ぐには応答を受けた時点のセッションも確かめる必要があり、表示された Toast は閉じるボタンで消せるため受け入れる。
- **引き出したナビの上のログアウトの失敗の Toast**:狭い画面で、引き出したナビからログアウトに失敗すると、Toast はナビを開いたまま画面の上の中央に出て、ナビの最初のリンクに重なる。重なりは Toast を閉じるか、ログアウトを送り直すまで続く。Toast は閉じるボタンで消せ、ナビの閉じるボタンは覆わない。ナビを開いているときだけ Toast の位置を変えるには、Toast の位置の決まり(`packages/ui/DECISIONS.md` の「Toast の位置」)をナビと一緒に組み直す必要があり、ログアウトの失敗のときだけなので受け入れる。
- **Zod を設定する順**:`main.tsx` の最初の import で Zod を設定することは、テストで確かめていない。順が崩れると、CSP の違反が console に1件戻るだけで、検査の結果は変わらない。確かめるには、CSP を掛けたブラウザでビルドを開くテストが要り、手間に見合わない。
- **言語を切り替えたときに出ている知らせ**:入力欄の誤りの知らせか、失敗の Toast を出したまま、ナビで言語を切り替えると、その文は前の言語のまま残る(ページモジュールの編集で、タイトルを空にして保存し、English に替えて確かめた)。フォームの部品と、ページモジュール・パスキー・デプロイ用のトークンの検証は、確かめたときに訳した文字列を持ち、React Aria Components もその文字列を持ち続ける。Toast も、出したときに訳した文字列を queue に持つ。誤りの知らせは、次に確かめたとき(送り直す・入力を直す)か、Dialog や画面を開き直したときに、今の言語になる。Toast は閉じれば消える。出るのは、知らせを出したまま言語を替えたときだけで、中身は正しい。直すには、誤りと Toast を訳のキーと引数で持ち、描くときに訳す形に、フォームの部品・Toast・各 feature をそろえて替える必要があり、手間に見合わないので受け入れる。
- **管理画面固有の utility の merge 登録**:`apps/admin/src/app/app.css` に置く管理画面固有の utility(`below-page-bar`・`aspect-image`・`h-image-preview`・`max-h-field-image`・`max-h-viewer-image`・`image-caption-background`・`article-editor-colors`・`article-source-editor`・`article-wysiwyg-editor`・`max-w-article-toolbar`)は、`packages/ui` に管理画面固有の名前を持ち込まないため `@analemma/ui/tv` の `classGroups` には登録しない。現状これらを同じ組の Tailwind CSS の class と `merge` や `tv` で上書き合成する箇所は無く、必要になった時点で管理画面側に拡張した `merge`・`tv` を置く。
