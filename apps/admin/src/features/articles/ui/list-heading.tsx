import type { ReactNode } from "react";

import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

const listHeading = tv({
  slots: {
    root: "flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1",
    title: "wrap-anywhere",
    note: "text-fg-muted tabular-nums",
    aside: "ms-auto text-fg-muted",
  },
});

const { root, title: titleStyle, note, aside: asideStyle } = listHeading();

type Props = {
  /** 見出しの ID(まとまりの名前として参照する)。 */
  id: string;
  /** 見出しの文言。 */
  title: string;
  /** 年を出す見出しか(数字の字体で大きく出す)。 */
  year: boolean;
  /** 見出しに添える件数。 */
  count: string;
  /** 右端に添える補足(並び順など)。 */
  aside?: string | undefined;
};

/** 記事のまとまりの見出しと件数。 */
export const ListHeading = ({
  id,
  title,
  year,
  count,
  aside,
}: Props): ReactNode => {
  const role = year ? "page" : "section";

  return (
    <div className={root()}>
      <h2
        className={typography({
          role,
          numeric: year,
          className: titleStyle(),
        })}
        id={id}
      >
        {title}
      </h2>
      <span className={typography({ role: "caption", className: note() })}>
        {count}
      </span>
      {aside !== undefined && (
        <span
          className={typography({ role: "caption", className: asideStyle() })}
        >
          {aside}
        </span>
      )}
    </div>
  );
};
