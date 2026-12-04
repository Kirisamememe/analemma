import type { ReactNode } from "react";

import { Icon } from "@analemma/ui/primitives/graphics";
import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

import { initialOf } from "./logic/article-initial";

const articleInitial = tv({
  base: [
    "flex size-full items-center justify-center",
    "text-fg/30 select-none",
  ],
});

type Props = {
  /** 記事のタイトル。 */
  title: string;
};

/** カバーの無い記事を、タイトルの頭の1文字で見分ける。 */
export const ArticleInitial = ({ title }: Props): ReactNode => (
  <span
    aria-hidden="true"
    className={typography({ role: "page-header", className: articleInitial() })}
  >
    {initialOf(title) ?? <Icon name="file-text" size="lg" />}
  </span>
);
