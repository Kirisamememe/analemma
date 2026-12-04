import { type ReactNode, useRef } from "react";

import { EmptyState } from "@analemma/ui/patterns";
import { Button } from "@analemma/ui/primitives/button";
import { tv } from "@analemma/ui/tv";

import { groupByYear } from "./logic/article-years";
import { ArticleRow, type ArticleRowHandle } from "./row/article-row";
import { YearSection } from "./year-section";

import type { ArticleSummary } from "@/features/articles/queries/articles-query";
import { useTranslate } from "@/i18n/use-translate";

/** 記事の一覧の並び順(書いた日時か、公開した日時)。 */
export type ArticleOrder = "written" | "published";

const articleList = tv({ base: "@container/articles flex flex-col gap-6" });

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
  /** 最後の行が外れたときに focus を移す関数。 */
  onLastRemoved?: () => void;
};

/** 記事を、並び順の日時の年ごとにまとめて並べる一覧。 */
export const ArticleList = ({
  articles,
  order,
  hrefOf,
  pinnedTagIds,
  filtered,
  onShowAll,
  onLastRemoved,
}: Props): ReactNode => {
  const t = useTranslate();
  const listRef = useRef<HTMLDivElement>(null);
  const handles = useRef(new Map<string, ArticleRowHandle>());
  const datetimeOf = DATETIMES[order];

  const register = (articleId: string, handle: ArticleRowHandle | null) => {
    if (handle === null) handles.current.delete(articleId);
    else handles.current.set(articleId, handle);
  };

  const focusAfterRemove = (articleId: string) => {
    const current = handles.current.get(articleId);

    if (current === undefined) return;

    const active = document.activeElement;

    if (
      active !== null &&
      active !== document.body &&
      !current.row.contains(active)
    ) {
      return;
    }

    const byRow = new Map<Element, ArticleRowHandle>(
      [...handles.current.values()].map((handle) => [handle.row, handle]),
    );

    const ordered = [...(listRef.current?.children ?? [])].flatMap((section) =>
      [...(section.lastElementChild?.children ?? [])].flatMap((node) => {
        const handle = byRow.get(node);

        return handle === undefined ? [] : [handle];
      }),
    );

    const index = ordered.indexOf(current);
    const neighbor = ordered[index + 1] ?? ordered[index - 1];

    if (neighbor === undefined) {
      onLastRemoved?.();
    } else {
      neighbor.focus();
    }
  };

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
    <div ref={listRef} className={articleList()}>
      {groupByYear(articles, datetimeOf).map((group) => (
        <YearSection
          key={group.year ?? "none"}
          count={group.rows.length}
          year={group.year}
        >
          {group.rows.map((article) => (
            <ArticleRow
              key={article.id}
              article={article}
              datetime={datetimeOf(article)}
              href={hrefOf(article.id)}
              pinnedTagIds={pinnedTagIds}
              register={register}
              onBeforeRemove={focusAfterRemove}
            />
          ))}
        </YearSection>
      ))}
    </div>
  );
};
