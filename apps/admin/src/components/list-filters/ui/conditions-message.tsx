import type { ReactNode } from "react";

import { typography } from "@analemma/ui/typography";

type Props = {
  /** 知らせる一文。 */
  children: string;
};

/** 絞り込みの条件のボタンの隣で、読み上げにも知らせる一文。 */
export const ConditionsMessage = ({ children }: Props): ReactNode => (
  <output
    className={typography({
      role: "caption",
      className: "truncate text-fg-muted",
    })}
  >
    {children}
  </output>
);
