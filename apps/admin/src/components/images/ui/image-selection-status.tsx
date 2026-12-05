import type { ReactNode } from "react";

import { merge } from "@analemma/ui/merge";
import { typography } from "@analemma/ui/typography";

/** フッターで長いタイトルを1行に収め、選択が変わったことを知らせる。 */
export const ImageSelectionStatus = ({
  label,
}: Readonly<Record<"label", string>>): ReactNode => (
  <output
    className={merge(
      "max-w-48 truncate md:max-w-80",
      "rounded-control bg-surface px-2 py-1 text-fg-muted",
      typography({ role: "caption" }),
    )}
    title={label}
  >
    {label}
  </output>
);
