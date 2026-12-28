import type { ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";

/** 情報の欄の枠に渡す値。 */
type Props = {
  /** 欄の名前。 */
  label: string;
  /** 欄の中身。 */
  children: ReactNode;
};

/** ページモジュールの情報を並べ、広い画面で高さに収まらなければ中だけスクロールする欄。 */
export const PanelFrame = ({ label, children }: Props): ReactNode => (
  <VStack
    aria-label={label}
    as="section"
    className="@md:-mx-2 @md:overflow-y-auto @md:px-2"
    gap={6}
  >
    {children}
  </VStack>
);
