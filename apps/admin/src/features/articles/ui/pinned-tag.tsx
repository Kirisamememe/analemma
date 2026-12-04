import type { ReactNode } from "react";

import { Icon } from "@analemma/ui/primitives/graphics";
import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

const pinnedTag = tv({
  slots: {
    root: [
      "inline-flex max-w-full min-w-0 items-center gap-1",
      "rounded-xs bg-surface-muted px-1.5 text-fg-muted",
    ],
    name: "min-w-0 truncate",
  },
});

const { root, name: nameStyle } = pinnedTag();

type Props = {
  /** 固定タグの名前。 */
  name: string;
};

/** 記事に付けた、固定タグの名前。 */
export const PinnedTag = ({ name }: Props): ReactNode => (
  <span className={typography({ role: "caption", className: root() })}>
    <Icon name="pin" size="xs" />
    <span className={nameStyle()}>{name}</span>
  </span>
);
