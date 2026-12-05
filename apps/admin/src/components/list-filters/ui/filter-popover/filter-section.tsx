import type { ReactNode } from "react";

import { Stack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { typography } from "@analemma/ui/typography";

type FilterSectionProps = {
  /** まとまりの上に出す見出し(読み上げでは、中の操作の名前が伝える)。 */
  heading?: string | undefined;
  /** 前のまとまりとの間に線を引くか。 */
  separated?: boolean;
  /** まとまりの中の操作。 */
  children: ReactNode;
};

/** 絞り込みの Popover の中を、見出しの付いたまとまりに分ける。 */
export const FilterSection = ({
  heading,
  separated = false,
  children,
}: FilterSectionProps): ReactNode => (
  <Stack className={merge("p-1", separated && "separator-t")} gap={1}>
    {heading !== undefined && (
      <p
        aria-hidden="true"
        className={merge(
          typography({ role: "caption" }),
          "px-2 pt-1 text-fg-muted",
        )}
      >
        {heading}
      </p>
    )}
    {children}
  </Stack>
);
