import { memo, type ReactNode, useRef } from "react";

import { Icon } from "@analemma/ui/primitives/graphics";
import { Link } from "@analemma/ui/primitives/navigation";
import {
  ActionMenu,
  type ActionMenuItem,
} from "@analemma/ui/primitives/overlays";
import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

import { CoverImage } from "../cover-image";
import { coverSourceOf } from "../logic/cover-source";
import { splitPinnedTags } from "../logic/pinned-tags";
import { PinnedTag } from "../pinned-tag";

import { useSaveDraftUnpublished } from "@/features/articles/hooks/use-save-draft-unpublished";
import type { DraftSummary } from "@/features/articles/queries/articles-query";
import { formatMonthDayTime } from "@/i18n/format-date-time";
import { useLocale, useTranslate } from "@/i18n/use-translate";

const draftCard = tv({
  slots: {
    root: [
      "relative isolate flex min-w-0",
      "rounded-control bg-surface shadow-control edge-outer",
    ],
    inner: [
      "flex min-w-0 grow flex-col gap-2 @lg/drafts:min-h-44",
      "ps-4 pe-3 pt-3 pb-4",
    ],
    head: "grid grid-cols-1 items-center gap-2",
    edited: "col-start-1 row-start-1 min-w-0 truncate text-fg-muted",
    title: "col-span-2 row-start-2 wrap-anywhere",
    menu: "relative col-start-2 row-start-1",
    opening: "line-clamp-2 wrap-anywhere text-fg-muted",
    bottom: "mt-auto flex min-h-5 min-w-0 flex-wrap items-center gap-1 pt-1",
    resume: "ms-auto hidden items-center gap-1 text-fg-muted",
    coverFrame: "hidden shrink-0 items-center p-4 ps-0",
  },
  variants: {
    untitled: {
      true: { title: "text-fg-muted" },
    },
    wide: {
      true: {
        opening: "@2xl/drafts:line-clamp-3",
        resume: "@2xl/drafts:inline-flex",
        coverFrame: "@2xl/drafts:flex",
      },
    },
  },
});

const { root, inner, head, edited, menu, title: titleStyle } = draftCard();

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
  const style = draftCard({ wide });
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
    <article ref={registerCard} className={root()}>
      <div className={inner()}>
        <div className={head()}>
          <span
            className={typography({ role: "caption", className: edited() })}
          >
            {t("articles.edited", {
              datetime: formatMonthDayTime(locale, draft.updatedAt),
            })}
          </span>
          <h3
            className={typography({
              role: "section",
              className: titleStyle({ untitled: draft.title === null }),
            })}
          >
            <Link ref={linkRef} href={href} variant="stretched">
              {title}
            </Link>
          </h3>
          <div className={menu()}>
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
        <p className={typography({ role: "body", className: style.opening() })}>
          {draft.opening}
        </p>
        <div className={style.bottom()}>
          {pinned.map((tag) => (
            <PinnedTag key={tag.id} name={tag.name} />
          ))}
          <span
            aria-hidden="true"
            className={typography({
              role: "caption-bold",
              className: style.resume(),
            })}
          >
            {t("articles.resume")}
            <Icon name="arrow-right" size="sm" />
          </span>
        </div>
      </div>
      {cover !== undefined && (
        <div className={style.coverFrame()}>
          <CoverImage place="card" source={cover} />
        </div>
      )}
    </article>
  );
};

/** 書きかけの記事を、書き出しと一緒に見せるカード。 */
export const DraftCard = memo(DraftCardContent);
