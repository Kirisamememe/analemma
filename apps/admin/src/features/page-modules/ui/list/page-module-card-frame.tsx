import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";

type Props = {
  /** 一覧の項目か、読み込み中の skeleton を囲む要素か。 */
  as?: "div" | "li";
  /** カードの中身。 */
  children: ReactNode;
};

/** ページモジュールのカードの面と余白。 */
export const PageModuleCardFrame = ({
  as = "li",
  children,
}: Props): ReactNode => (
  <HStack
    as={as}
    className={[
      "relative isolate min-h-17",
      "rounded-control border bg-surface shadow-control",
      "py-3 ps-4 pe-3",
    ]}
    gap={3}
    wrap={false}
  >
    {children}
  </HStack>
);
