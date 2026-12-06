import type { ReactNode } from "react";

import { Cluster } from "@analemma/ui/layout";

import { CoverImage } from "../cover-image";
import { coverSourceOf } from "../logic/cover-source";
import { ArticleInitial } from "./article-initial";

import type { ArticleSummary } from "@/features/articles/queries/articles-query";

type Props = {
  /** 記事のカバー。 */
  cover: ArticleSummary["cover"];
  /** 記事のタイトル(カバーが無いときに頭の1文字を出す)。 */
  title: string;
};

/** 一覧で記事を見分けるための、小さなカバー。 */
export const ArticleCover = ({ cover, title }: Props): ReactNode => {
  const source = coverSourceOf(cover);

  return (
    <Cluster
      align="stretch"
      as="span"
      className={[
        "h-15 w-20 shrink-0 overflow-hidden",
        "rounded-xs bg-surface-muted",
        "@max-sm/articles:hidden @2xl/articles:h-12 @2xl/articles:w-16",
      ]}
      gap={0}
      wrap={false}
    >
      {source === undefined ? (
        <ArticleInitial title={title} />
      ) : (
        <CoverImage place="row" source={source} />
      )}
    </Cluster>
  );
};
