import { memo, type ReactNode, useRef } from "react";

import { Cluster, Heading, Stack, Text } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { Icon } from "@analemma/ui/primitives/graphics";
import { Link } from "@analemma/ui/primitives/navigation";
import {
  ActionMenu,
  type ActionMenuItem,
} from "@analemma/ui/primitives/overlays";

import { CoverImage } from "../cover-image";
import { coverSourceOf } from "../logic/cover-source";
import { splitPinnedTags } from "../logic/pinned-tags";
import { PinnedTag } from "../pinned-tag";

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
};

const DraftCardContent = ({
  draft,
  href,
  wide,
  pinnedTagIds,
  register,
  onBeforeRemove,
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

  const actions: readonly ActionMenuItem<"unpublish">[] = [
    { id: "unpublish", label: t("articles.saveUnpublished"), icon: "eye-off" },
  ];

  return (
    <Cluster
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
      <Stack
        className={["min-w-0 grow @lg/drafts:min-h-44", "ps-4 pe-3 pt-3 pb-4"]}
        gap={2}
      >
        <div className="grid grid-cols-1 items-center gap-2">
          <Text
            as="span"
            className="col-start-1 row-start-1 min-w-0"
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
          <div className="relative col-start-2 row-start-1">
            <ActionMenu
              isPending={saving.isPending}
              items={actions}
              label={t("articles.actions", { title })}
              pendingLabel={t("ui.pending")}
              onAction={() => {
                saving.save();
              }}
            />
          </div>
        </div>
        <Text
          className={merge("line-clamp-2", wide && "@2xl/drafts:line-clamp-3")}
          tone="muted"
          variant="body"
        >
          {draft.opening}
        </Text>
        <Cluster className="mt-auto min-h-5 min-w-0 pt-1" gap={1}>
          {pinned.map((tag) => (
            <PinnedTag key={tag.id} name={tag.name} />
          ))}
          {wide && (
            <Cluster
              aria-hidden
              as="span"
              className="ms-auto text-fg-muted @max-2xl/drafts:hidden"
              gap={1}
              inline
              wrap={false}
            >
              <Text as="span" variant="caption-bold">
                {t("articles.resume")}
              </Text>
              <Icon name="arrow-right" size="sm" />
            </Cluster>
          )}
        </Cluster>
      </Stack>
      {cover !== undefined && (
        <Cluster
          className="shrink-0 p-4 ps-0 @max-2xl/drafts:hidden"
          gap={0}
          wrap={false}
        >
          <CoverImage place="card" source={cover} />
        </Cluster>
      )}
    </Cluster>
  );
};

/** 書きかけの記事を、書き出しと一緒に見せるカード。 */
export const DraftCard = memo(DraftCardContent);
