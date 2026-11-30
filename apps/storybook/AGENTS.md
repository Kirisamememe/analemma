# storybook(Storybook のアプリ)

理由は同じフォルダの `DECISIONS.md` にある。管理画面の決まりは `apps/admin/AGENTS.md`、デザインシステムの決まりは `packages/ui/AGENTS.md` にある。

## 構成

- 管理画面(`apps/admin`)とデザインシステム(`packages/ui`)の部品と画面を、light と dark、言語ごとに見比べるためのアプリ。依存の向きは、このアプリ → 管理画面・ui だけ。管理画面と `packages/` は、このアプリを import しない(lint と `tooling/structure/` のテストで止まる)。
- `.storybook/`:Storybook の設定(`main.ts`・`preview.tsx`)と、story を管理画面と同じ言語・配色・router の中で描く枠(`story-frame.tsx`)と、html の `lang` と `data-theme` を当てる hook(`use-html-preferences.ts`)と、story の名前の検査(`story-names.ts`・`check-story-catalog.ts`・`check-story-index.ts`)と、管理画面の CSS を読む `app.css`。
- `src/`:story と `src/__tests__/` だけを置く。story は、管理画面の `src/` と同じ相対パス(`packages/ui/src/` の部品は、その相対パスに `ui/` を付けたパス)に、`<名前>.stories.ts`(JSX を書くなら `.stories.tsx`)で置く(例:`packages/ui/src/primitives/button.tsx` の story は `src/ui/primitives/button.stories.tsx`)。`__stories__` のフォルダは作らない。
- `src/__tests__/`:story を描くテスト(DOM を使う)。`__tests__/`:設定のテスト(DOM を使わない)。
- `@/` は、このアプリでも管理画面の `src/` を指す(`tsconfig.json` の `paths`)。story は `@analemma/ui/...` のように ui の部品を、`@/features/...` のように管理画面の部品を import する。管理画面の `src/` の外にあるファイル(`vite.config.ts`・`test-setup/`)は、管理画面の `package.json` の `exports` に挙げたものを、`@analemma/admin/...` で import する。
- Vite の設定は管理画面のものを、テストの前処理(`bunfig.toml` の preload)は ui の package の `test-setup/` のものを読み、写さない。見本の写真は、管理画面の `sample-photos/` にある。

## 書き方

- 部品を足したら、`src/` の、部品と同じ相対パスに story を足し、`src/__tests__/stories.test.tsx` の一覧にも足す。story は画面のコードと同じ決まりで、部品と props だけで組む(lint で止まる)。title と export 名は `DECISIONS.md` の「Storybook」の命名規則に従う。tone・variant・状態(無効・送信中・invalid など)ごとに story を分け、見比べられるようにする。
- story の title と export 名は、サイドバーの並びと story の ID になるので、変えるときは理由を考える。
- story の中に、管理画面の部品と同じ形を書き写さない。足りない部品や props は、管理画面に足す。
- `.tsx` には、component を1つだけ書く(`.storybook/` で、lint が止める。story とテストは対象にしない)。
- React の effect は、管理画面と同じく、`tooling/lint/config/admin-overrides.ts` の `ADMIN_EFFECT_HOOKS` に載せた hook の直下でだけ使う(`.storybook/` にも掛かる)。

## 開発とテスト

- Storybook は `bun run storybook`(`http://localhost:6006`)。ツールバーで light・dark と言語を切り替える。
- `src/` のテストは、リポジトリの直下の `bun test` からは外し、`apps/storybook` の `bun test` で流す(`bun run test:storybook`)。`bunfig.toml` が、`packages/ui/test-setup/` で DOM を用意してから流す。`__tests__/` のテストは、DOM を用意しない直下の `bun test` で流す。

## セルフレビューの観点

- story の title と export 名を変えていないか。変えたなら、理由と、サイドバーの並びへの影響を確かめたか。
- 部品の見た目を作ったり変えたりしたら、Storybook をブラウザで開き、light と dark、状態ごとに描いて、並び・中心・余白を測ったか(アイコンと文字の中心、左右と上下の余白)。happy-dom のテストは配置を計算しないので、通っても見た目のずれは残る。
- story に、決まった文言を直接書いていないか(見本の文は訳を通さずに書くが、画面の story は訳を出す)。
