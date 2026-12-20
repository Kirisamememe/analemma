import type { ReactNode } from "react";

import type { ArticleListStatus } from "@analemma/contract";

import { countArticleConditions } from "./logic/article-counts";
import {
  type ArticleListOptions,
  type ChangeArticleList,
  isArticleFiltered,
} from "./logic/article-filter";
import type { ArticleSummary } from "./queries/articles-query";
import type { ArticleOrder } from "./ui/article-list";

import {
  FilterPopover,
  type TagMatch,
  type TagMatchControl,
} from "@/components/list-filters/filter-popover";
import { ListConditions } from "@/components/list-filters/ui/list-conditions";
import { ListOrder } from "@/components/list-filters/ui/list-order";
import { useTranslate } from "@/i18n/use-translate";

const NO_STATUSES: readonly ArticleListStatus[] = [];

type Props = {
  /** 読み込んだ、下書きでない記事。 */
  articles: readonly ArticleSummary[];
  /** 選んでいる並び順と、状態とタグの絞り込み。 */
  options: ArticleListOptions;
  /** 一覧の条件を選び直す関数。 */
  onChange: ChangeArticleList;
  /** 絞り込みをまとめて解除する操作。 */
  onClear: () => void;
};

/** 記事の一覧の、状態と一致条件を選ぶボタンと、並び順。 */
export const ArticleConditions = ({
  articles,
  options,
  onChange,
  onClear,
}: Props): ReactNode => {
  const t = useTranslate();

  const {
    order: rawOrder,
    statuses: selectedStatuses,
    tags: selectedTags,
    match,
  } = options;

  const order: ArticleOrder = rawOrder ?? "written";

  const conditions = countArticleConditions(articles, {
    tags: selectedTags,
    match,
    statuses: selectedStatuses,
  });

  const multiple = Array.isArray(selectedTags) && selectedTags.length > 1;

  const statuses = [
    {
      status: "published" as const,
      label: t("articles.published"),
      count: conditions.byStatus.published,
    },
    {
      status: "unpublished" as const,
      label: t("articles.unpublished"),
      count: conditions.byStatus.unpublished,
    },
  ];

  const orders = [
    { value: "written" as const, label: t("articles.writtenOrder") },
    { value: "published" as const, label: t("articles.publishedOrder") },
  ];

  const matchControl: TagMatchControl | undefined = multiple
    ? {
        match: match ?? "any",
        counts: conditions.byMatch,
        onMatch: (next: TagMatch) => {
          onChange((current) => ({ ...current, match: next }));
        },
      }
    : undefined;

  return (
    <ListConditions
      filters={
        <FilterPopover
          statuses={statuses}
          selection={{
            selected: selectedStatuses ?? NO_STATUSES,
            onSelect: (next) => {
              onChange((current) => ({ ...current, statuses: next }));
            },
          }}
          countLabel={(count) => t("articles.count", { count })}
          tags={matchControl}
          filtered={isArticleFiltered(options)}
          onClear={onClear}
        />
      }
      order={
        <ListOrder
          label={t("articles.order")}
          options={orders}
          value={order}
          onChange={(value) => {
            onChange((current) => ({
              ...current,
              order: value === "published" ? "published" : undefined,
            }));
          }}
        />
      }
    />
  );
};
