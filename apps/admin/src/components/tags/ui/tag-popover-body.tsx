import type { ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";
import { ScrollView } from "@analemma/ui/primitives/navigation";

type Props = {
  /** スクロールバーのアクセシブルな名前。 */
  label: string;
  /** タグの検索欄と候補。 */
  children: ReactNode;
};

/** 付けるタグを選ぶ Popover の中身。 */
export const TagPopoverBody = ({ label, children }: Props): ReactNode => (
  <ScrollView
    orientation="vertical"
    scrollbar="overlay"
    inset="horizontal"
    label={label}
  >
    <VStack className="py-3" gap={3}>
      {children}
    </VStack>
  </ScrollView>
);
