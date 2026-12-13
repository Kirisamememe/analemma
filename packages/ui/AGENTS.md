# ui(デザインシステム)

設計の判断と理由は同じフォルダの `DECISIONS.md` にある。

## 設計の原則

- 部品は値を props で受け、業務知識(フォーム・query・router の状態や型、API の形、訳)を持たない。
- `primitives/` は自分の props の型を持ち、React Aria Components の props の型を `extends`・流用しない。
- 部品を足したら、`apps/storybook` に対応する story を足す。
- テストは `@testing-library/react` をそのまま使い、i18next の Provider で包まない。

## 作業を終える前の確認

- `primitives/` の props 型に React Aria Components の props 型を流用していないか。
- 部品の見た目を作ったり変えたりしたら、Storybook をブラウザで開き、light・dark・各状態・最小幅 360px で並び・中心・余白を目視確認したか。
