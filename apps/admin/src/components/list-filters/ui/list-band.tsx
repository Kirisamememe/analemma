import type { ReactNode } from "react";

import { tv } from "@analemma/ui/tv";

const band = tv({
  variants: {
    variant: {
      toolbar: "flex flex-col gap-2",
      tagRailSlot: "min-h-10",
      search: "shrink-0 px-4 pt-3 pb-2",
      suggestions: "flex flex-col py-3",
      searchResults: "flex flex-col pb-3",
    },
  },
});

type Props = {
  /** 操作を置く場所。 */
  variant: keyof typeof band.variants.variant;
  /** まとめる操作。 */
  children: ReactNode;
};

/** 一覧の上の絞り込みと、タグの候補の Popover で、操作をまとめる場所。 */
export const ListBand = ({ variant, children }: Props): ReactNode => (
  <div className={band({ variant })}>{children}</div>
);
