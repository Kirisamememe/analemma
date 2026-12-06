import type { ReactNode } from "react";

import { Cluster } from "@analemma/ui/layout";
import { Icon } from "@analemma/ui/primitives/graphics";
import { typography } from "@analemma/ui/typography";

import { initialOf } from "./logic/article-initial";

type Props = {
  /** 記事のタイトル。 */
  title: string;
};

/** カバーの無い記事を、タイトルの頭の1文字で見分ける。 */
export const ArticleInitial = ({ title }: Props): ReactNode => (
  <Cluster
    aria-hidden
    as="span"
    className={typography({
      role: "page-header",
      className: ["size-full", "text-fg/30 select-none"],
    })}
    gap={0}
    justify="center"
    wrap={false}
  >
    {initialOf(title) ?? <Icon name="file-text" size="lg" />}
  </Cluster>
);
