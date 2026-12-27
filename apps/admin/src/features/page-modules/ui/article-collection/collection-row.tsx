import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { Icon, type IconName } from "@analemma/ui/primitives/graphics";

type Props = {
  /** 状態を表すアイコン。 */
  icon: IconName;
  /** 読み込めなかったことか、選び直しが要ることを伝えるか。 */
  isDanger?: boolean;
  /** 一覧の枠の中に置くか。 */
  isEmbedded?: boolean;
  /** 状態を伝える文と、次にできる操作。 */
  children: ReactNode;
};

/** 記事を並べられない理由と、次にできる操作を1行で出す。 */
export const CollectionRow = ({
  icon,
  isDanger = false,
  isEmbedded = false,
  children,
}: Props): ReactNode => (
  <HStack
    className={merge(
      "min-h-12 py-1.5 ps-3 pe-2",
      !isEmbedded && "rounded-control border border-dashed",
    )}
    gap={2}
    wrap={false}
  >
    <Icon className={isDanger ? "text-danger" : "text-fg-muted"} name={icon} />
    {children}
  </HStack>
);
