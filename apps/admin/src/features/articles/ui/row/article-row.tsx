import { memo, type ReactNode, useRef } from "react";

import { HStack, VStack } from "@analemma/ui/layout";
import { Badge } from "@analemma/ui/primitives/badge";
import { Link } from "@analemma/ui/primitives/navigation";
import {
  ActionMenu,
  type ActionMenuItem,
} from "@analemma/ui/primitives/overlays";
import { Text } from "@analemma/ui/typography";

import { DeleteArticleDialog } from "../delete-article-dialog";
import { splitPinnedTags } from "../logic/pinned-tags";
import { ArticleCover } from "./article-cover";
import { ArticleDate } from "./article-date";
import { ArticleTags } from "./article-tags";

import { useDeleteArticle } from "@/features/articles/hooks/use-delete-article";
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
  /** 削除した行を一覧から外す直前に呼ぶ関数。 */
  onBeforeDelete?: (id: string) => void;
};

const ArticleRowContent = ({
  article,
  href,
  datetime,
  pinnedTagIds,
  register,
  onBeforeChange,
  onBeforeDelete,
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

  const deleting = useDeleteArticle({
    id: article.id,
    title,
    list: "articles",
    onBeforeRemove: () => {
      onBeforeDelete?.(article.id);
    },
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

  const actions: readonly ActionMenuItem<"toggle" | "delete">[] = [
    published
      ? { id: "toggle", label: t("articles.unpublish"), icon: "eye-off" }
      : { id: "toggle", label: t("articles.publish"), icon: "globe" },
    { id: "delete", label: t("articles.delete"), icon: "trash-2" },
  ];

  const act = (action: "toggle" | "delete") => {
    if (action === "delete") deleting.confirm();
    else publication.toggle();
  };

  const details = (
    <VStack className="grow" gap={0.5}>
      <HStack gap={2} wrap={false}>
        <Link ref={linkRef} href={href} variant="stretched">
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
    <HStack
      as="li"
      className="relative isolate py-2"
      gap={3}
      ref={registerRow}
      wrap={false}
    >
      {datetime === null ? (
        <span className="w-8 shrink-0" />
      ) : (
        <ArticleDate datetime={datetime} />
      )}
      <ArticleCover cover={article.cover} title={title} />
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
        isPending={publication.isPending || deleting.isPending}
        items={actions}
        label={t("articles.actions", { title })}
        pendingLabel={t("ui.pending")}
        onAction={act}
      />
      <DeleteArticleDialog
        isOpen={deleting.isConfirming}
        isPending={deleting.isPending}
        status={article.status}
        title={title}
        onCancel={deleting.cancel}
        onDelete={deleting.remove}
      />
    </HStack>
  );
};

/** 記事の一覧の1行。 */
export const ArticleRow = memo(ArticleRowContent);
