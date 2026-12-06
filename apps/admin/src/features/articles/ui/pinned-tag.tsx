import type { ReactNode } from "react";

import { Icon } from "@analemma/ui/primitives/graphics";
import { typography } from "@analemma/ui/typography";

type Props = {
  /** 固定タグの名前。 */
  name: string;
};

/** 記事に付けた、固定タグの名前。 */
export const PinnedTag = ({ name }: Props): ReactNode => (
  <span
    className={typography({
      role: "caption",
      className: [
        "inline-flex max-w-full min-w-0 items-center gap-1",
        "rounded-xs bg-surface-muted px-1.5 text-fg-muted",
      ],
    })}
  >
    <Icon name="pin" size="xs" />
    <span className="min-w-0 truncate">{name}</span>
  </span>
);
