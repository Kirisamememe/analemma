import { memo, type ReactNode, useRef } from "react";

import { Grid, HStack, VStack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { Icon } from "@analemma/ui/primitives/graphics";
import { Link } from "@analemma/ui/primitives/navigation";
import {
  ActionMenu,
  type ActionMenuItem,
} from "@analemma/ui/primitives/overlays";
import { Heading, Text } from "@analemma/ui/typography";

import { CoverImage } from "../cover-image";
import { DeleteArticleDialog } from "../delete-article-dialog";
import { coverSourceOf } from "../logic/cover-source";
import { splitPinnedTags } from "../logic/pinned-tags";
import { PinnedTag } from "../pinned-tag";

import { useDeleteArticle } from "@/features/articles/hooks/use-delete-article";
import { useSaveDraftUnpublished } from "@/features/articles/hooks/use-save-draft-unpublished";
import type { DraftSummary } from "@/features/articles/queries/articles-query";
import { formatMonthDayTime } from "@/i18n/format-date-time";
import { useLocale, useTranslate } from "@/i18n/use-translate";

/** 下書きのカードと focus の移し先(focus を移すときに使う)。 */
export type DraftCardHandle = {
  /** カードの要素。 */
  readonly card: HTMLElement;
  /** カードのリンクへ focus を移す関数。 */
  readonly focus: () => void;
};

type Props = {
  /** 出す下書き。 */
  draft: DraftSummary;
  /** 下書きを開く行き先。 */
  href: string;
  /** 棚に1枚だけ置くか。 */
  wide: boolean;
  /** 固定タグの ID の集合。 */
  pinnedTagIds: ReadonlySet<string>;
  /** カードとリンクの要素を棚へ登録する関数。 */
  register?: (id: string, handle: DraftCardHandle | null) => void;
  /** カードを棚から外す直前に呼ぶ関数。 */
  onBeforeRemove?: (id: string) => void;
  /** 削除したカードを棚から外す直前に呼ぶ関数。 */
  onBeforeDelete?: (id: string) => void;
};

const DraftCardContent = ({
  draft,
  href,
  wide,
  pinnedTagIds,
  register,
  onBeforeRemove,
  onBeforeDelete,
}: Props): ReactNode => {
  const t = useTranslate();
  const locale = useLocale();
  const linkRef = useRef<HTMLAnchorElement>(null);
  const title = draft.title ?? t("articles.untitled");
  const { pinned } = splitPinnedTags(draft.tags, pinnedTagIds);
  const cover = wide ? coverSourceOf(draft.cover) : undefined; // 広くないカードは、カバーを出さない

  const saving = useSaveDraftUnpublished({
    id: draft.id,
    title,
    onBeforeRemove: () => {
      onBeforeRemove?.(draft.id);
    },
  });

  const deleting = useDeleteArticle({
    id: draft.id,
    title,
    list: "drafts",
    onBeforeRemove: () => {
      onBeforeDelete?.(draft.id);
    },
  });

  const registerCard = (card: HTMLElement | null) => {
    if (register === undefined || card === null) {
      return undefined;
    }

    register(draft.id, {
      card,
      focus: () => {
        linkRef.current?.focus();
      },
    });

    return () => {
      register(draft.id, null);
    };
  };

  const actions: readonly ActionMenuItem<"unpublish" | "delete">[] = [
    { id: "unpublish", label: t("articles.saveUnpublished"), icon: "eye-off" },
    { id: "delete", label: t("articles.delete"), icon: "trash-2" },
  ];

  const act = (action: "unpublish" | "delete") => {
    if (action === "delete") deleting.confirm();
    else saving.save();
  };

  return (
    <HStack
      as="article"
      align="stretch"
      className={[
        "relative isolate",
        "rounded-control bg-surface shadow-control edge-outer",
      ]}
      gap={0}
      ref={registerCard}
      wrap={false}
    >
      <VStack className={["grow @sm:min-h-44", "ps-4 pe-3 pt-3 pb-4"]} gap={2}>
        <Grid align="center" className="grid-cols-1" gap={2}>
          <Text
            as="span"
            className="col-start-1 row-start-1"
            tone="muted"
            truncate
            variant="caption"
          >
            {t("articles.edited", {
              datetime: formatMonthDayTime(locale, draft.updatedAt),
            })}
          </Text>
          <Heading
            className="col-span-2 row-start-2"
            level={3}
            variant="section"
          >
            <Link ref={linkRef} href={href} variant="stretched">
              {title}
            </Link>
          </Heading>
          <ActionMenu
            className="relative col-start-2 row-start-1"
            isPending={saving.isPending || deleting.isPending}
            items={actions}
            label={t("articles.actions", { title })}
            pendingLabel={t("ui.pending")}
            onAction={act}
          />
        </Grid>
        <Text
          className={merge("line-clamp-2", wide && "@md:line-clamp-3")}
          tone="muted"
          variant="body"
        >
          {draft.opening}
        </Text>
        <HStack className="mt-auto min-h-5 pt-1" gap={1}>
          {pinned.map((tag) => (
            <PinnedTag key={tag.id} name={tag.name} />
          ))}
          {wide && (
            <HStack
              aria-hidden
              as="span"
              className="ms-auto hidden text-fg-muted @md:inline-flex"
              gap={1}
              inline
              wrap={false}
            >
              <Text as="span" variant="caption-bold">
                {t("articles.resume")}
              </Text>
              <Icon name="arrow-right" size="sm" />
            </HStack>
          )}
        </HStack>
      </VStack>
      {cover !== undefined && (
        <div className="hidden shrink-0 self-center p-4 ps-0 @md:block">
          <CoverImage place="card" source={cover} />
        </div>
      )}
      <DeleteArticleDialog
        isOpen={deleting.isConfirming}
        isPending={deleting.isPending}
        status="draft"
        title={title}
        onCancel={deleting.cancel}
        onDelete={deleting.remove}
      />
    </HStack>
  );
};

/** 書きかけの記事を、書き出しと一緒に見せるカード。 */
export const DraftCard = memo(DraftCardContent);
