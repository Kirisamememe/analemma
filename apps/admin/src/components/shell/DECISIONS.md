# 決めたことと理由(shell)

管理画面の共通の枠(`AppShell`・`SideNav`・`PageTransition`・`AppLogo`)を置く。

## 再レンダリングの期待

- `SideNav` は狭い画面で drawer を開閉するための `isOpen` だけを持つ。開閉で再レンダリングするのは `SideNav` とその配下のナビ項目だけで、画面本体(`AppShell` の `children`)には影響しないため、追加の memo 化は行わない。

## 割り切ったこと

特になし。
