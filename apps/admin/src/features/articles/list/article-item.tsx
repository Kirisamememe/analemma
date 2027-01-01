import { memo, type ReactNode } from "react";

import { useToggleArticlePublication } from "@/features/articles/list/hooks/use-toggle-article-publication";
import { ArticleRow } from "@/features/articles/ui/row/article-row";
import type { ArticleSummary } from "@/queries/articles-query";

type Props = {
  /** 出す記事。 */
  article: ArticleSummary;
  /** 記事を開く行き先。 */
  href: string;
  /** 行に出す、並び順に使う日時(ISO 8601)。 */
  datetime: string | null;
  /** 固定タグの ID の集合。 */
  pinnedTagIds: ReadonlySet<string>;
  /** 記事を削除してよいか確かめる関数。 */
  onDelete: (article: ArticleSummary) => void;
};

const ArticleItemContent = ({
  article,
  href,
  datetime,
  pinnedTagIds,
  onDelete,
}: Props): ReactNode => {
  const publication = useToggleArticlePublication({
    id: article.id,
    title: article.title,
    published: article.status === "published",
  });

  return (
    <ArticleRow
      article={article}
      datetime={datetime}
      href={href}
      isPending={publication.isPending}
      pinnedTagIds={pinnedTagIds}
      onDelete={() => {
        onDelete(article);
      }}
      onTogglePublication={publication.toggle}
    />
  );
};

/** 記事の一覧の1件(行と、公開と非公開の操作)。 */
export const ArticleItem = memo(ArticleItemContent);
