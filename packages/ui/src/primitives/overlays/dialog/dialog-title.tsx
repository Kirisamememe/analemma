import type { ReactNode } from "react";
import { Heading } from "react-aria-components";

import { type ClassName, merge } from "@analemma/ui/merge";
import { typography } from "@analemma/ui/typography";

/** `DialogTitle` に渡す値。 */
type Props = {
  /** 見出しの中身。 */
  children: ReactNode;
  /** 外から足すクラス名。 */
  className?: ClassName | undefined;
};

/** `DialogFrame` の名前を伝える見出し。 */
export const DialogTitle = ({ children, className }: Props): ReactNode => (
  <Heading
    className={merge(
      "wrap-anywhere text-fg",
      typography({ role: "section" }),
      className,
    )}
    slot="title"
  >
    {children}
  </Heading>
);
