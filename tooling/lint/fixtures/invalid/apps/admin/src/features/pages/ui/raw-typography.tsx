import type { ReactNode } from "react";

import { typography } from "@analemma/ui/typography";

type Props = {
  /** 表示する文言。 */
  text: string;
};

/** typography() を span に直呼びする部品。 */
export const RawTypography = ({ text }: Props): ReactNode => (
  <div>
    <span className={typography({ role: "caption" })}>{text}</span>
    <textarea className={typography({ role: "body" })} readOnly value={text} />
  </div>
);
