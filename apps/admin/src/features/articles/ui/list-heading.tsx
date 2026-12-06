import type { ReactNode } from "react";

import { Cluster } from "@analemma/ui/layout";
import { typography } from "@analemma/ui/typography";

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
    <Cluster align="baseline" className="min-w-0 gap-x-2 gap-y-1" gap={0}>
      <h2
        className={typography({
          role,
          numeric: year,
          className: "wrap-anywhere",
        })}
        id={id}
      >
        {title}
      </h2>
      <span
        className={typography({
          role: "caption",
          className: "text-fg-muted tabular-nums",
        })}
      >
        {count}
      </span>
      {aside !== undefined && (
        <span
          className={typography({
            role: "caption",
            className: "ms-auto text-fg-muted",
          })}
        >
          {aside}
        </span>
      )}
    </Cluster>
  );
};
