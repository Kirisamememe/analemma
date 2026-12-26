import type { ComponentType, ReactNode } from "react";

/** 文言を props で受ける部品。 */
type LabelledProps = Record<string, string>;

/** 文言を受ける props に、訳を通さない文言を直接書いた画面。 */
export const LiteralLabels = ({
  Part,
}: Record<"Part", ComponentType<LabelledProps>>): ReactNode => (
  <Part
    cancelLabel="編集を続ける"
    closeLabel="閉じる"
    confirmLabel="削除"
    drawerCloseLabel="ナビを閉じる"
    drawerOpenLabel="ナビを開く"
    openLabel="ナビを開く"
    pendingLabel="処理中"
    requiredLabel="必須"
    toastCloseLabel="閉じる"
  />
);
