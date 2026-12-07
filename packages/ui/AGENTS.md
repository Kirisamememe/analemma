# ui(デザインシステム)

理由は同じフォルダの `DECISIONS.md` にある。管理画面(`apps/admin`)と Storybook のアプリ(`apps/storybook`)が、ソースのまま読む(ビルドしない)。component・JSX・memo 化・effect の書き方は、`apps/admin/AGENTS.md` の「書き方」と同じ決まりで、`src/` の全体に lint が掛かる。

## 構成

- `src/` の直下:`theme.css`、`animation.css`(animation の class と keyframes)、`app.css`(Tailwind の入口。`@source` で、このフォルダの class を拾う)、`tv.ts`(merge の設定を入れた `tv`)、`merge.ts`(配列対応の `ClassName` 型と `merge`)、`css-variables.ts`(部品が style で渡してよい CSS 変数の型)。
- `src/primitives/`:React Aria Components を包む部品。Dialog・Modal・Toast・Tooltip・選択肢の一覧・`FocusScope` は `primitives/overlays/`、並べ直せる一覧は `primitives/collections/`。
- `src/layout/`(並べ方:`VStack`・`HStack`・`ZStack`・`Grid`・`Overlay`・`ConstrainedBox`・`Center`)、`src/typography/`(文字の役割と `Text`・`Heading`)、`src/patterns/`(通知や読み込み状態の読み上げなど、複数の画面で使う共通の仕組み)。管理画面に固有の枠や画面構成の部品(`AppShell`・`SideNav`・`PageHeader`・`LoadingState`・`StatePanel`・`ActionList` など)は `apps/admin/src/components/*/ui/` に置く。
- `src/specimens/`:色と文字の見本と、story の展示用の枠 `story-stage.tsx`。本番のコードからは import できない(`tooling/structure/` のテストが止める)。story は `apps/storybook` に置く。
- `__tests__/`:`theme.css` などの CSS を読むテストと、React Compiler のテスト(DOM を使わない。直下の `bun test` が流す)。
- `test-setup/`:テストの前に読み込む、DOM の用意(happy-dom)と、製品のコードに React Compiler を通す plugin。管理画面と Storybook のアプリの `bunfig.toml` も、ここを読む(写さない)。
- import は、パッケージ名で書く(`@analemma/ui/primitives/button`、フォルダの入口は `@analemma/ui/layout`)。管理画面・Storybook のアプリ・ui のそれぞれの tsconfig の `paths` が、`@analemma/ui/*` を `packages/ui/src/*` に向ける。`app.css` の中の import は、相対パス(`./theme.css`)で書く。
- 依存の向きは、管理画面 → ui、Storybook のアプリ → ui・管理画面だけ。ui は、管理画面・Storybook のアプリ・contract を import せず、`package.json` にも書かない(止める仕組みは `DECISIONS.md` の「package に切り出す」)。
- 層と決まりは `DECISIONS.md`。文書で `ui/` と書くのは、この package の `src/` を指す。`features/*/ui/`・`components/*/ui/` は、管理画面の中の別の場所。

## 書き方

- 部品は、層の向き(patterns → primitives・layout)を守る。ui の製品のコードが import できるのは、`react`・`react-dom` と、ui の中のモジュール(`@analemma/ui/` か `./` で書く。`../` は使わない)と、場所ごとに決めたライブラリだけ。`primitives/` は React Aria Components(`react-aria-components`・`react-aria`・`@internationalized/date`)、`Icon` の部品は lucide-react、`tv.ts` は `tailwind-variants/config`。ほかは `Icon` を使い、`tv` は `tv.ts` から import する(ここまでは lint で止まる)。primitives は自分の props の型を持ち、ライブラリの props の型を extends しない(lint では止まらないので、セルフレビューで見る)。
- 部品は、値を props で受ける。業務の知識(フォーム・query・router の状態や型、API の形、決まった文面)を足すときは、ui の外(管理画面の側)に包む部品を置く(`apps/admin/AGENTS.md`)。
- 見た目を持つ公開コンポーネントはすべて `@analemma/ui/merge` の `ClassName`(`string | readonly string[]`)型で `className` を受け、内部で `tv` か `merge` で合成する(`src/__tests__/public-class-name.test.ts` で検査する)。layout や基本部品では、ref のためだけのラッパー要素を無くせるよう、必要に応じて型安全な `ref` も受ける。
- 部品の class は、`theme.css` の役割と `animation.css` の animation の class だけで書く。止める class と理由は `DECISIONS.md` の「検査」。止められたら、部品や役割を足すかを考え、`[…]` や抑制で逃げない。1つの文字列に書ける class は8個まで(`apps/admin/AGENTS.md` と同じ決まり)。
- 対応する最小幅は 360px(`theme.css` の base で `body` に `min-width: 360px` を当てる)。360px 未満の画面幅に合わせた分岐は書かない(360px 以上の画面で内側の幅が狭くなるコンテナや、文字を拡大したときへの対応は除く)。
- 部品を足したら、Storybook のアプリに story を足す(`apps/storybook/AGENTS.md`)。story は `apps/storybook/src/ui/` に、`src/` と同じ相対パスで置く(`src/primitives/button.tsx` の story は `apps/storybook/src/ui/primitives/button.stories.tsx`)。
- テストは、`@testing-library/react` の `render`・`renderHook` をそのまま使う。部品は訳を引かないので、i18next の Provider で包まない。

## 開発とテスト

- `src/` のテストは、リポジトリの直下の `bun test` からは外し、`packages/ui` の `bun test` で流す(`bun run test:ui`)。`bunfig.toml` が、`test-setup/` で DOM を用意してから流す。`__tests__/` のテストは、DOM を用意しない直下の `bun test` で流す。
- 部品は `bun run storybook`(`apps/storybook`。`http://localhost:6006`)で見る。

## セルフレビューの観点

- primitives の props の型に、React Aria Components の props の型を流用していないか。
- 部品の見た目を作ったり変えたりしたら、Storybook(`apps/storybook`)をブラウザで開き、light と dark、状態ごとに描いて、最小幅の 360px を含め並び・中心・余白を測ったか(アイコンと文字の中心、左右と上下の余白)。happy-dom のテストは配置を計算しないので、通っても見た目のずれは残る。
- ui から、管理画面・Storybook のアプリ・contract を import していないか。
