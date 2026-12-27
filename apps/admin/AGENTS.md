# admin(Stilus、管理画面)

設計の判断と理由は同じフォルダの `DECISIONS.md`、デザインシステム(`packages/ui`)の決まりは `packages/ui/AGENTS.md`・`packages/ui/DECISIONS.md` にある。

## 設計の原則

- React + TanStack Router + TanStack Query の SPA として作り、SSR や route の code splitting は行わない。
- route の `beforeLoad` や `loader` で通信の応答を待たない。データは画面内で取得し、読み込み中・失敗・空の状態を共通部品(`LoadingState`・`ErrorState`・`QueryContent` など)で示す。
- memo 化は React Compiler に任せる。`useCallback`・`useMemo`・`memo` はまず書かず、再レンダリングや関数 identity のテストが落ちた境界にだけ手で書く。
- `packages/ui/` には業務知識を持ち込まない。フォーム・query・router・API の型や決まった文面を足す層は管理画面側に置き、文字列1つ渡せば済むなら包まずに props で渡す。
- ボタンは共通の `Button` を使い、専用ボタンを作るなら理由を一番近い `DECISIONS.md` に書く。操作を送信している間はボタンを無効化し、取り消せない操作は確認の Dialog を挟む。
- 線は `border` を既定にし、画像やスクロールする中身に接する縁だけ `edge-*` にする(`packages/ui/DECISIONS.md` の「枠と面の境界」)。
- ロジックはできる限り `.ts` に切り出してテストし、`.tsx` のコンポーネントテストは利用者に見える結果の違いを確かめる(飾りの出し分けにはテストを書かない)。
- state を足す・置く場所を変えたら、一番近い `DECISIONS.md` の「再レンダリングの期待」と実測テストを見直す。

## 作業を終える前の確認

- `.tsx` に `.ts` へ切り出せるロジックが残っていないか。
- 小さな子孫の操作が祖先や兄弟を再レンダリングしていないか。
- 部品の見た目を作ったり変えたりしたら、Storybook をブラウザで開き、light・dark・各状態・最小幅 360px で並び・中心・余白を目視確認したか(happy-dom は配置を計算しない)。
