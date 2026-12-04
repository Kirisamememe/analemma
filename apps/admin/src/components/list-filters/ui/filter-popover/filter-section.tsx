import type { ReactNode } from "react";

import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

const filterSection = tv({
  slots: {
    root: "flex flex-col gap-1 p-1",
    heading: "px-2 pt-1 text-fg-muted",
  },
  variants: { separated: { true: { root: "separator-t" } } },
});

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
}: FilterSectionProps): ReactNode => {
  const { root, heading: headingStyle } = filterSection({ separated });

  return (
    <div className={root()}>
      {heading !== undefined && (
        <p
          aria-hidden="true"
          className={typography({ role: "caption", className: headingStyle() })}
        >
          {heading}
        </p>
      )}
      {children}
    </div>
  );
};
