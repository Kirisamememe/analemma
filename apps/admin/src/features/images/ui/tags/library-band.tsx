import type { ReactNode } from "react";

import { tv } from "@analemma/ui/tv";

const band = tv({
  variants: {
    variant: {
      toolbar: "flex flex-col gap-2",
      tagRailSlot: "min-h-10",
      conditions:
        "@container/library flex min-h-8 items-center gap-2 @max-xs:gap-1",
      filterStatus:
        "@container/status flex min-h-8 min-w-0 flex-1 items-center gap-1 @max-sm/library:gap-0.5",
      search: "shrink-0 px-4 pt-3 pb-2",
      suggestions: "flex flex-col py-3",
      searchResults: "flex flex-col pb-3",
      editor: "flex flex-col gap-3 separator-t pt-4",
      tagControls: "flex min-w-0 flex-wrap items-start gap-2",
    },
  },
});

/** 画像の一覧・情報欄で操作をまとめる場所。 */
type Props = {
  /** 操作を置く場所。 */
  variant: keyof typeof band.variants.variant;
  /** まとめる操作。 */
  children: ReactNode;
};

/** 写真の間に置く操作欄と情報欄。 */
export const LibraryBand = ({ variant, children }: Props): ReactNode => (
  <div className={band({ variant })}>{children}</div>
);
