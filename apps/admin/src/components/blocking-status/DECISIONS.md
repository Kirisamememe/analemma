# 決めたことと理由(画面全体の操作を止める StatusDialog)

保存中のように管理画面全体の操作を止めて `StatusDialog` を出し、作成後に編集画面へ移るような遷移をまたいで完了の知らせを見せ続ける仕組みは、特定の feature に置かず `src/components/blocking-status/` に置く。

- ログイン後の共通レイアウト(`SignedInLayout`)が特定の feature を import したり、URL の前方一致で feature の状態を制御したりする逆依存を避けるため。`SignedInLayout` は今の画面を見分ける `locationKey` を渡すだけにする。
- 進行中(`pending`)と完了(`success`)の2状態に特化した `StatusDialog` は業務フロー固有の UI であるため `packages/ui` には置かず、`ui/status-dialog.tsx` で `packages/ui` の汎用 `DialogFrame` と `DialogTitle` の上に組み立てる。
- 遷移をまたいで残すかどうかは、呼び出し側が `keepAcrossNextNavigation: true` で明示する。遷移を1回またぐとフラグを消費し、さらに別の画面へ移ったときは自動で閉じる。進行中(`pending`)や通常の完了(`success`)は遷移で即座に閉じる。
- `StatusDialog` を閉じた後の処理(focus の移動など)は、`onClose` で呼び出し側から渡す。遷移をまたいで元の要素が消えた場合の focus 先は、遷移先の画面が `registerFocusTarget` で登録し、`onClose` から `focusTarget()` を呼ぶ(登録は React の state にせず、登録・解除で再レンダリングしない。React Aria Components の `forwardRef` 経由の ref では cleanup 関数の戻り値に依存せず、`null` を受けたときに解除する)。

## 再レンダリングの期待

- `show`・`clear` で `StatusDialog` を開閉・切替しても、`BlockingStatusController` の参照は固定し、背景の画面全体(`children`)を再レンダリングしない(`__tests__/blocking-status-provider.test.tsx`)。

## 割り切ったこと

無し。
