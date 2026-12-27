import { memo, type ReactNode } from "react";

import { HStack, VStack } from "@analemma/ui/layout";
import { Badge } from "@analemma/ui/primitives/badge";
import { Link } from "@analemma/ui/primitives/navigation";
import {
  ActionMenu,
  type ActionMenuItem,
} from "@analemma/ui/primitives/overlays";
import { Text } from "@analemma/ui/typography";

import { splitPinnedTags } from "../logic/pinned-tags";
import { ArticleDate } from "./article-date";
import { ArticleTags } from "./article-tags";

import { ArticleCover } from "@/components/articles/ui/article-cover";
import { useToggleArticlePublication } from "@/features/articles/hooks/use-toggle-article-publication";
import { useTranslate } from "@/i18n/use-translate";
import type { ArticleSummary } from "@/queries/articles-query";

type Props = {
  /** 行に出す記事。 */
  article: ArticleSummary;
  /** 記事を開く行き先。 */
  href: string;
  /** 行に出す、並び順に使う日時(ISO 8601)。 */
  datetime: string | null;
  /** 固定タグの ID の集合。 */
  pinnedTagIds: ReadonlySet<string>;
  /** 行の記事を削除してよいか確かめる関数。 */
  onDelete: (article: ArticleSummary) => void;
};

const ArticleRowContent = ({
  article,
  href,
  datetime,
  pinnedTagIds,
  onDelete,
}: Props): ReactNode => {
  const t = useTranslate();
  const { title } = article;
  const published = article.status === "published";
  const tags = splitPinnedTags(article.tags, pinnedTagIds);

  const publication = useToggleArticlePublication({
    id: article.id,
    title,
    published,
  });

  const actions: readonly ActionMenuItem<"toggle" | "delete">[] = [
    published
      ? { id: "toggle", label: t("articles.unpublish"), icon: "eye-off" }
      : { id: "toggle", label: t("articles.publish"), icon: "globe" },
    { id: "delete", label: t("articles.delete"), icon: "trash-2" },
  ];

  const act = (action: "toggle" | "delete") => {
    if (action === "delete") onDelete(article);
    else publication.toggle();
  };

  const details = (
    <VStack className="grow" gap={0.5}>
      <HStack gap={2} wrap={false}>
        <Link href={href} variant="stretched">
          <Text as="span" truncate variant="label">
            {title}
          </Text>
        </Link>
        {!published && (
          <Badge className="whitespace-nowrap" tone="neutral">
            {t("articles.unpublished")}
          </Badge>
        )}
      </HStack>
      {article.summary !== null && (
        <Text as="span" tone="muted" truncate variant="caption">
          {article.summary}
        </Text>
      )}
    </VStack>
  );

  return (
    <HStack as="li" className="relative isolate py-2" gap={3} wrap={false}>
      {datetime === null ? (
        <span className="w-8 shrink-0" />
      ) : (
        <ArticleDate datetime={datetime} />
      )}
      <ArticleCover
        className="hidden h-12 w-16 @sm:flex"
        cover={article.cover}
        title={title}
      />
      <VStack
        className={["grow", "@sm:flex-row @sm:items-center @sm:gap-4"]}
        gap={1}
      >
        {details}
        <ArticleTags
          className="@sm:w-56 @sm:shrink-0"
          pinnedTags={tags.pinned}
          published={published}
          tags={tags.others}
        />
      </VStack>
      <ActionMenu
        className="relative shrink-0"
        isPending={publication.isPending}
        items={actions}
        label={t("articles.actions", { title })}
        pendingLabel={t("ui.pending")}
        onAction={act}
      />
    </HStack>
  );
};

/** 記事の一覧の1行。 */
export const ArticleRow = memo(ArticleRowContent);
