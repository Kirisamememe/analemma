# 決めたことと理由(shell)

管理画面の共通の枠(`AppShell`・`SideNav`・`ContentContainer`・`PageContainer`・`PageTransition`・`AppLogo`)を置く。

## ページ幅

- `PageContainer` は管理画面の画面種別に応じた最大幅(`narrow`=`max-w-sm`・`form`=`max-w-xl`・`page`=`max-w-2xl`)で中身を中央に寄せる。
- `packages/ui` の `theme.css` には汎用サイズ目盛り(`--max-width-xs`〜`2xl`)だけを置き、`OverlayFrame`(`Modal` の `form`=`max-w-xl`・`page`=`max-w-2xl`)とフォーム幅・一覧幅をそろえる前提で同じ目盛りを参照する。

## 画面の高さに収める画面

- 記事の編集の画面のように、中身が自分でスクロールする画面は、`AppShell` の `fill` で、本文の領域を画面の高さに収め、上下左右の余白を外す。ページ全体をスクロールさせると、エディタのツールバーと保存の状態が本文と一緒に流れるため。
- `fill` にするかは、route の `staticData` の `fillsScreen` で、画面ごとに決める。サインイン後の枠(`SignedInLayout`)は、移り終えた画面の値を読む。枠のほかの部分は同じなので、別の部品に分けない。

## container query の基準と段

- 管理画面の `@container` 定義は `ContentContainer` 1 箇所だけに閉じ込め、名前付きコンテナ(`@container/*`)は禁止する。
- container query の段は `@sm:`(42rem / 672px・タブレット〜PC 標準のメイン境界)と `@md:`(64rem / 1024px・大画面 PC 向けの保険)の 2 段に統一する。
- `Modal` は `AppShell` の `main` の外に描かれるため、内部で `@sm:` を使うページ幅モーダル(`ImagePickerBody` など)の中身では `ContentContainer` で包み直す。

## 再レンダリングの期待

- `SideNav` は狭い画面で drawer を開閉するための `isOpen` だけを持つ。開閉で再レンダリングするのは `SideNav` とその配下のナビ項目だけで、画面本体(`AppShell` の `children`)には影響しないため、追加の memo 化は行わない。

## 割り切ったこと

特になし。
