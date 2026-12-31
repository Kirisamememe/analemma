import type { ReactNode } from "react";

import { Grid, HStack, VStack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { Icon } from "@analemma/ui/primitives/graphics";
import { Link } from "@analemma/ui/primitives/navigation";
import {
  ActionMenu,
  type ActionMenuItem,
} from "@analemma/ui/primitives/overlays";
import { Heading, Text } from "@analemma/ui/typography";

import { splitPinnedTags } from "../logic/pinned-tags";
import { PinnedTag } from "../pinned-tag";

import { coverSourceOf } from "@/components/articles/logic/cover-source";
import { CoverImage } from "@/components/articles/ui/cover-image";
import { formatMonthDayTime } from "@/i18n/format-date-time";
import { useLocale, useTranslate } from "@/i18n/use-translate";
import type { DraftSummary } from "@/queries/articles-query";

type Props = {
  /** 出す下書き。 */
  draft: DraftSummary;
  /** カードに出すタイトル(無題の下書きは、無題と出す)。 */
  title: string;
  /** 下書きを開く行き先。 */
  href: string;
  /** 下書きの一覧に1枚だけ置くか。 */
  wide: boolean;
  /** 固定タグの ID の集合。 */
  pinnedTagIds: ReadonlySet<string>;
  /** 非公開としての保存のリクエストを送信中か。 */
  isPending: boolean;
  /** 下書きを非公開として保存する関数。 */
  onSaveUnpublished: () => void;
  /** 下書きを削除してよいか確かめる関数。 */
  onDelete: () => void;
};

/** 書きかけの記事を、本文の冒頭と一緒に見せるカード。 */
export const DraftCard = ({
  draft,
  title,
  href,
  wide,
  pinnedTagIds,
  isPending,
  onSaveUnpublished,
  onDelete,
}: Props): ReactNode => {
  const t = useTranslate();
  const locale = useLocale();
  const { pinned } = splitPinnedTags(draft.tags, pinnedTagIds);
  const cover = wide ? coverSourceOf(draft.cover) : undefined; // 広くないカードは、カバーを出さない

  const actions: readonly ActionMenuItem<"unpublish" | "delete">[] = [
    { id: "unpublish", label: t("articles.saveUnpublished"), icon: "eye-off" },
    { id: "delete", label: t("articles.delete"), icon: "trash-2" },
  ];

  const act = (action: "unpublish" | "delete") => {
    if (action === "delete") onDelete();
    else onSaveUnpublished();
  };

  return (
    <HStack
      as="article"
      align="stretch"
      className={[
        "relative isolate",
        "rounded-control border bg-surface shadow-control",
      ]}
      gap={0}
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
            <Link href={href} variant="stretched">
              {title}
            </Link>
          </Heading>
          <ActionMenu
            className="relative col-start-2 row-start-1"
            isPending={isPending}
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
    </HStack>
  );
};
