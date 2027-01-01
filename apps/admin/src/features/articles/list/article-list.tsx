import type { ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";

import { ArticleItem } from "./article-item";
import { groupByYear } from "./logic/article-years";

import { EmptyState } from "@/components/states/ui/empty-state";
import { YearSection } from "@/features/articles/ui/year-section";
import { useTranslate } from "@/i18n/use-translate";
import type { ArticleSummary } from "@/queries/articles-query";

/** 記事の一覧の並び順(書いた日時か、公開した日時)。 */
export type ArticleOrder = "written" | "published";

const DATETIMES = {
  written: (article: ArticleSummary) => article.datetime,
  published: (article: ArticleSummary) => article.publishedAt,
} as const;

type Props = {
  /** 並べる記事(並べる順)。 */
  articles: readonly ArticleSummary[];
  /** 並び順(年のまとまりと、行に出す日時も、これで決まる)。 */
  order: ArticleOrder;
  /** 記事を開く行き先を作る関数。 */
  hrefOf: (id: string) => string;
  /** 固定タグの ID の集合。 */
  pinnedTagIds: ReadonlySet<string>;
  /** 条件で記事を絞り込んでいるか。 */
  filtered: boolean;
  /** 絞り込みを解除して、すべての記事を出す操作。 */
  onShowAll: () => void;
  /** 記事を削除してよいか確かめる関数。 */
  onDelete: (article: ArticleSummary) => void;
};

/** 記事を、並び順の日時の年ごとにまとめて並べる一覧。 */
export const ArticleList = ({
  articles,
  order,
  hrefOf,
  pinnedTagIds,
  filtered,
  onShowAll,
  onDelete,
}: Props): ReactNode => {
  const t = useTranslate();
  const datetimeOf = DATETIMES[order];

  if (articles.length === 0 && !filtered) {
    return <EmptyState icon="file-text" title={t("articles.empty")} />;
  }

  if (articles.length === 0) {
    return (
      <EmptyState
        actions={
          <Button size="sm" onPress={onShowAll}>
            {t("articles.showAll")}
          </Button>
        }
        icon="file-text"
        title={t("articles.noMatches")}
      />
    );
  }

  return (
    <VStack gap={6}>
      {groupByYear(articles, datetimeOf).map((group) => (
        <YearSection
          key={group.year ?? "none"}
          count={group.rows.length}
          year={group.year}
        >
          {group.rows.map((article) => (
            <ArticleItem
              key={article.id}
              article={article}
              datetime={datetimeOf(article)}
              href={hrefOf(article.id)}
              pinnedTagIds={pinnedTagIds}
              onDelete={onDelete}
            />
          ))}
        </YearSection>
      ))}
    </VStack>
  );
};
