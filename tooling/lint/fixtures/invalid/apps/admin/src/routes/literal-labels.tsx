import type { ComponentType, ReactNode } from "react";

/** 文言を props で受ける部品。 */
type LabelledProps = Record<string, string>;

/** 文言を受ける props に、訳を通さない文言を直接書いた画面。 */
export const LiteralLabels = ({
  Part,
}: Record<"Part", ComponentType<LabelledProps>>): ReactNode => (
  <Part
    activeLabel="選択中"
    cancelLabel="編集を続ける"
    closeLabel="閉じる"
    collapseLabel="タグをたたむ"
    confirmLabel="削除"
    drawerCloseLabel="ナビを閉じる"
    drawerOpenLabel="ナビを開く"
    expandLabel="タグをすべて表示"
    fixLabel="直す"
    kindLabel="見出し"
    moreLabel="残りのタグ"
    openLabel="ナビを開く"
    parentLabel="親の項目"
    pendingLabel="処理中"
    removeLabel="タグを外す"
    requiredLabel="必須"
    toastCloseLabel="閉じる"
  />
);
