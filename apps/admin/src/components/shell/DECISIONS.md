# 決めたことと理由(shell)

管理画面の共通の枠(`AppShell`・`SideNav`・`PageContainer`・`PageTransition`・`AppLogo`)を置く。

## ページ幅

- `PageContainer` は管理画面の画面種別に応じた最大幅(`narrow`=`max-w-sm`・`form`=`max-w-xl`・`page`=`max-w-2xl`)で中身を中央に寄せる。
- `packages/ui` の `theme.css` には汎用サイズ目盛り(`--max-width-xs`〜`2xl`)だけを置き、`OverlayFrame`(`Modal` の `form`=`max-w-xl`・`page`=`max-w-2xl`)とフォーム幅・一覧幅をそろえる前提で同じ目盛りを参照する。

## 再レンダリングの期待

- `SideNav` は狭い画面で drawer を開閉するための `isOpen` だけを持つ。開閉で再レンダリングするのは `SideNav` とその配下のナビ項目だけで、画面本体(`AppShell` の `children`)には影響しないため、追加の memo 化は行わない。

## 割り切ったこと

特になし。
