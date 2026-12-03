import type { ReactNode } from "react";

import { tv } from "@analemma/ui/tv";

const band = tv({
  variants: {
    variant: {
      editor: "flex flex-col gap-3 separator-t pt-4",
      tagControls: "flex min-w-0 flex-wrap items-start gap-2",
      popoverBody: "py-3",
    },
  },
});

/** 画像の追加や情報欄で操作と入力欄をまとめる場所。 */
type Props = {
  /** 操作を置く場所。 */
  variant: keyof typeof band.variants.variant;
  /** まとめる操作。 */
  children: ReactNode;
};

/** 画像の追加や情報欄に置く枠。 */
export const LibraryBand = ({ variant, children }: Props): ReactNode => (
  <div className={band({ variant })}>{children}</div>
);
