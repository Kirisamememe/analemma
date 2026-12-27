import type { ReactNode } from "react";

import { HStack, ZStack } from "@analemma/ui/layout";
import { Icon } from "@analemma/ui/primitives/graphics";
import { tv } from "@analemma/ui/tv";

const diffCell = tv({
  slots: { cell: "h-full p-2", sign: "inline-flex pt-1" },
  variants: {
    kind: {
      removed: { cell: "diff-removed", sign: "diff-removed-sign" },
      added: { cell: "diff-added", sign: "diff-added-sign" },
    },
  },
});

/** 前後を左右に並べるときの片側に渡す値。 */
type Props = {
  /** 前の側か、後の側か。 */
  kind: "removed" | "added";
  /** 片側の中身。 */
  children: ReactNode;
};

/** 左に「−」か「+」を置き、前と後を面の色で分ける片側。 */
export const DiffCell = ({ kind, children }: Props): ReactNode => {
  const { cell, sign } = diffCell({ kind });

  return (
    <HStack align="start" className={cell()} gap={2} wrap={false}>
      <span className={sign()}>
        <Icon
          name={kind === "removed" ? "minus" : "plus"}
          size="sm"
          weight="bold"
        />
      </span>
      <ZStack align="start" className="grow">
        {children}
      </ZStack>
    </HStack>
  );
};
