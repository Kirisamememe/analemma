import { type ReactNode, useRef } from "react";

import { VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";

import { groupByYear } from "./logic/article-years";
import { ArticleRow, type ArticleRowHandle } from "./row/article-row";
import { YearSection } from "./year-section";

import { EmptyState } from "@/components/states/ui/empty-state";
import type { ArticleSummary } from "@/features/articles/queries/articles-query";
import { useTranslate } from "@/i18n/use-translate";

/** 記事の一覧の並び順(書いた日時か、公開した日時)。 */
export type ArticleOrder = "written" | "published";

const DATETIMES = {
  written: (article: ArticleSummary) => article.datetime,
  published: (article: ArticleSummary) => article.publishedAt,
} as const;

/** 削除して一覧から外れる行と、focus の移し先。 */
type DeletedRow =
  | {
      /** 削除した記事の ID。 */
      readonly id: string;
      /** 次(末尾なら前)の行。 */
      readonly neighbor: ArticleRowHandle | undefined;
    }
  | undefined;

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
  /** 記事を削除してよいか確かめる関数(一覧から外す直前に呼ぶ関数も渡す)。 */
  onDelete: (article: ArticleSummary, onBeforeRemove: () => void) => void;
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
  onDelete,
  onLastRemoved,
}: Props): ReactNode => {
  const t = useTranslate();
  const listRef = useRef<HTMLDivElement>(null);
  const showAllRef = useRef<HTMLButtonElement>(null);
  const handles = useRef(new Map<string, ArticleRowHandle>());

  const deleted = useRef<DeletedRow>(undefined);
  const datetimeOf = DATETIMES[order];

  const register = (articleId: string, handle: ArticleRowHandle | null) => {
    if (handle !== null) {
      handles.current.set(articleId, handle);

      return;
    }

    handles.current.delete(articleId);

    if (deleted.current?.id !== articleId) return;

    queueMicrotask(() => {
      if (handles.current.has(articleId)) return;

      const neighbor = deleted.current?.neighbor;
      deleted.current = undefined;

      if (neighbor?.row.isConnected === true) neighbor.focus();
      else if (showAllRef.current === null) onLastRemoved?.();
      else showAllRef.current.focus();
    });
  };

  const neighborOf = (current: ArticleRowHandle) => {
    const byRow = new Map<Element, ArticleRowHandle>(
      [...handles.current.values()].map((handle) => [handle.row, handle]),
    );

    const ordered = [...(listRef.current?.children ?? [])]
      .flatMap((section) =>
        Array.from(section.lastElementChild?.children ?? []),
      )
      .map((node) => byRow.get(node))
      .filter((handle) => handle !== undefined);

    const index = ordered.indexOf(current);

    return ordered[index + 1] ?? ordered[index - 1];
  };

  const focusAfterDelete = (articleId: string) => {
    const current = handles.current.get(articleId);

    if (current === undefined) return;

    deleted.current = { id: articleId, neighbor: neighborOf(current) };
  };

  const askDelete = (article: ArticleSummary) => {
    onDelete(article, () => {
      focusAfterDelete(article.id);
    });
  };

  const prepareFocus = (articleId: string): (() => void) | undefined => {
    const current = handles.current.get(articleId);

    if (current === undefined) return undefined;

    const active = document.activeElement;

    if (
      active !== null &&
      active !== document.body &&
      !current.row.contains(active)
    ) {
      return undefined;
    }

    const neighbor = neighborOf(current);

    return () => {
      queueMicrotask(() => {
        const nextCurrent = handles.current.get(articleId);

        if (nextCurrent !== undefined) {
          if (!nextCurrent.row.contains(document.activeElement)) {
            nextCurrent.focus();
          }
        } else if (neighbor?.row.isConnected === true) {
          neighbor.focus();
        } else if (showAllRef.current === null) {
          onLastRemoved?.();
        } else {
          showAllRef.current.focus();
        }
      });
    };
  };

  if (articles.length === 0 && !filtered) {
    return <EmptyState icon="file-text" title={t("articles.empty")} />;
  }

  if (articles.length === 0) {
    return (
      <EmptyState
        actions={
          <Button ref={showAllRef} size="sm" onPress={onShowAll}>
            {t("articles.showAll")}
          </Button>
        }
        icon="file-text"
        title={t("articles.noMatches")}
      />
    );
  }

  return (
    <VStack gap={6} ref={listRef}>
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
              onBeforeChange={prepareFocus}
              onDelete={askDelete}
            />
          ))}
        </YearSection>
      ))}
    </VStack>
  );
};
