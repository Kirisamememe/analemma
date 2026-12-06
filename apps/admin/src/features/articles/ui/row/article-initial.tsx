import type { ReactNode } from "react";

import { Icon } from "@analemma/ui/primitives/graphics";
import { typography } from "@analemma/ui/typography";

import { initialOf } from "./logic/article-initial";

type Props = {
  /** 記事のタイトル。 */
  title: string;
};

/** カバーの無い記事を、タイトルの頭の1文字で見分ける。 */
export const ArticleInitial = ({ title }: Props): ReactNode => (
  <span
    aria-hidden="true"
    className={typography({
      role: "page-header",
      className: [
        "flex size-full items-center justify-center",
        "text-fg/30 select-none",
      ],
    })}
  >
    {initialOf(title) ?? <Icon name="file-text" size="lg" />}
  </span>
);
