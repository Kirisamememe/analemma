# 決めたことと理由(shell)

管理画面の共通の枠(`AppShell`・`SideNav`・`ContentContainer`・`PageContainer`・`PageTransition`・`AppLogo`)を置く。

## ページ幅

- `PageContainer` は管理画面の画面種別に応じた最大幅(`narrow`=`max-w-sm`・`form`=`max-w-xl`・`page`=`max-w-2xl`)で中身を中央に寄せる。
- `packages/ui` の `theme.css` には汎用サイズ目盛り(`--max-width-xs`〜`2xl`)だけを置き、`OverlayFrame`(`Modal` の `form`=`max-w-xl`・`page`=`max-w-2xl`)とフォーム幅・一覧幅をそろえる前提で同じ目盛りを参照する。

## container query の基準と段

- 管理画面の `@container` 定義は `ContentContainer` 1 箇所だけに閉じ込め、名前付きコンテナ(`@container/*`)は禁止する。
- container query の段は `@sm:`(42rem / 672px・タブレット〜PC 標準のメイン境界)と `@md:`(64rem / 1024px・大画面 PC 向けの保険)の 2 段に統一する。
- `Modal` は `AppShell` の `main` の外に描かれるため、内部で `@sm:` を使うページ幅モーダル(`ImagePickerBody` など)の中身では `ContentContainer` で包み直す。

## 再レンダリングの期待

- `SideNav` は狭い画面で drawer を開閉するための `isOpen` だけを持つ。開閉で再レンダリングするのは `SideNav` とその配下のナビ項目だけで、画面本体(`AppShell` の `children`)には影響しないため、追加の memo 化は行わない。

## 割り切ったこと

特になし。
