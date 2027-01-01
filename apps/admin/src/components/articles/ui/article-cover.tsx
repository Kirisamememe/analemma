import type { ReactNode } from "react";

import { type ClassName, merge } from "@analemma/ui/merge";

import { coverSourceOf } from "../logic/cover-source";
import { ArticleInitial } from "./article-initial";
import { CoverImage } from "./cover-image";

import type { ArticleSummary } from "@/queries/articles-query";

type Props = {
  /** 記事のカバー。 */
  cover: ArticleSummary["cover"];
  /** 記事のタイトル(カバーが無いときに頭の1文字を出す)。 */
  title: string;
  /** 枠の大きさと、出す幅。 */
  className: ClassName;
};

/** 一覧で記事を見分けるための、小さなカバー。 */
export const ArticleCover = ({ cover, title, className }: Props): ReactNode => {
  const source = coverSourceOf(cover);

  return (
    <span
      className={merge(
        "block shrink-0 overflow-hidden rounded-xs bg-surface-muted",
        className,
      )}
    >
      {source === undefined ? (
        <ArticleInitial title={title} />
      ) : (
        <CoverImage place="row" source={source} />
      )}
    </span>
  );
};
