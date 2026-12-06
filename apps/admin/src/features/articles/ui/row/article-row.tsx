import { memo, type ReactNode, useRef } from "react";

import { Stack } from "@analemma/ui/layout";
import { Badge } from "@analemma/ui/primitives/badge";
import { Link } from "@analemma/ui/primitives/navigation";
import {
  ActionMenu,
  type ActionMenuItem,
} from "@analemma/ui/primitives/overlays";
import { typography } from "@analemma/ui/typography";

import { splitPinnedTags } from "../logic/pinned-tags";
import { ArticleCover } from "./article-cover";
import { ArticleDate } from "./article-date";
import { ArticleTags } from "./article-tags";

import { useToggleArticlePublication } from "@/features/articles/hooks/use-toggle-article-publication";
import type { ArticleSummary } from "@/features/articles/queries/articles-query";
import { useTranslate } from "@/i18n/use-translate";

/** 記事の行と focus の移し先(行が外れるときの focus 退避に使う)。 */
export type ArticleRowHandle = {
  /** 行の要素。 */
  readonly row: HTMLElement;
  /** 行のリンクへ focus を移す関数。 */
  readonly focus: () => void;
};

type Props = {
  /** 行に出す記事。 */
  article: ArticleSummary;
  /** 記事を開く行き先。 */
  href: string;
  /** 行に出す、並び順に使う日時(ISO 8601)。 */
  datetime: string | null;
  /** 固定タグの ID の集合。 */
  pinnedTagIds: ReadonlySet<string>;
  /** 行とリンクの要素を一覧へ登録する関数。 */
  register?: (id: string, handle: ArticleRowHandle | null) => void;
  /** 公開状態を変える直前に呼ぶ関数(完了後に focus を戻す関数を返す)。 */
  onBeforeChange?: (id: string) => (() => void) | undefined;
};

const ArticleRowContent = ({
  article,
  href,
  datetime,
  pinnedTagIds,
  register,
  onBeforeChange,
}: Props): ReactNode => {
  const t = useTranslate();
  const linkRef = useRef<HTMLAnchorElement>(null);
  const { title } = article;
  const published = article.status === "published";
  const tags = splitPinnedTags(article.tags, pinnedTagIds);

  const publication = useToggleArticlePublication({
    id: article.id,
    title,
    published,
    onBeforeChange: () => onBeforeChange?.(article.id),
  });

  const registerRow = (row: HTMLElement | null) => {
    if (register === undefined || row === null) {
      return undefined;
    }

    register(article.id, {
      row,
      focus: () => {
        linkRef.current?.focus();
      },
    });

    return () => {
      register(article.id, null);
    };
  };

  const actions: readonly ActionMenuItem<"publish" | "unpublish">[] = [
    published
      ? { id: "unpublish", label: t("articles.unpublish"), icon: "eye-off" }
      : { id: "publish", label: t("articles.publish"), icon: "globe" },
  ];

  return (
    <li
      ref={registerRow}
      className="relative isolate flex items-center gap-3 py-2"
    >
      {datetime === null ? (
        <span className="w-8 shrink-0" />
      ) : (
        <ArticleDate datetime={datetime} />
      )}
      <ArticleCover cover={article.cover} title={title} />
      <Stack
        className={[
          "min-w-0 grow",
          "@2xl/articles:flex-row @2xl/articles:items-center @2xl/articles:gap-4",
        ]}
        gap={1}
      >
        <Stack className="min-w-0 grow" gap={0.5}>
          <div className="flex min-w-0 items-center gap-2">
            <Link ref={linkRef} href={href} variant="stretched">
              <span
                className={typography({
                  role: "label",
                  className: "min-w-0 truncate",
                })}
              >
                {title}
              </span>
            </Link>
            {!published && (
              <span className="shrink-0 whitespace-nowrap">
                <Badge tone="neutral">{t("articles.unpublished")}</Badge>
              </span>
            )}
          </div>
          {article.summary !== null && (
            <span
              className={typography({
                role: "caption",
                className: "truncate text-fg-muted",
              })}
            >
              {article.summary}
            </span>
          )}
        </Stack>
        <div className="min-w-0 @2xl/articles:w-56 @2xl/articles:shrink-0">
          <ArticleTags
            pinnedTags={tags.pinned}
            published={published}
            tags={tags.others}
          />
        </div>
      </Stack>
      <div className="relative shrink-0">
        <ActionMenu
          isPending={publication.isPending}
          items={actions}
          label={t("articles.actions", { title })}
          pendingLabel={t("ui.pending")}
          onAction={() => {
            publication.toggle();
          }}
        />
      </div>
    </li>
  );
};

/** 記事の一覧の1行。 */
export const ArticleRow = memo(ArticleRowContent);
