import type { ReactNode } from "react";

import { ScrollView } from "@analemma/ui/primitives/navigation";

type Props = {
  /** スクロールバーのアクセシブルな名前。 */
  label: string;
  /** タグの検索欄と候補。 */
  children: ReactNode;
};

/** 画像に付けるタグを選ぶ Popover の中身。 */
export const ImageTagPopoverBody = ({ label, children }: Props): ReactNode => (
  <ScrollView
    orientation="vertical"
    scrollbar="overlay"
    inset="horizontal"
    label={label}
  >
    <div className="py-3">{children}</div>
  </ScrollView>
);
