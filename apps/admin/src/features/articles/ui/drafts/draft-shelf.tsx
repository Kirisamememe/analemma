import { type ReactNode, useId, useRef } from "react";

import { Stack } from "@analemma/ui/layout";
import { tv } from "@analemma/ui/tv";

import { ListHeading } from "../list-heading";
import { DraftCard, type DraftCardHandle } from "./draft-card";

import type { DraftSummary } from "@/features/articles/queries/articles-query";
import { useTranslate } from "@/i18n/use-translate";

const draftShelf = tv({
  slots: {
    cards: "grid gap-3",
  },
  variants: {
    columns: {
      one: { cards: "" },
      two: { cards: "@lg/drafts:grid-cols-2" },
      three: { cards: "@lg/drafts:grid-cols-2 @2xl/drafts:grid-cols-3" },
    },
  },
});

const COLUMNS = ["one", "one", "two"] as const;

type Props = {
  /** 並べる下書き(最後に編集した順)。 */
  drafts: readonly DraftSummary[];
  /** 下書きを開く行き先を作る関数。 */
  hrefOf: (id: string) => string;
  /** 固定タグの ID の集合。 */
  pinnedTagIds: ReadonlySet<string>;
  /** 最後の下書きが外れたときに focus を移す関数。 */
  onLastRemoved?: () => void;
};

/** 書きかけの記事を、ほかの記事より上にまとめて見せる棚。 */
export const DraftShelf = ({
  drafts,
  hrefOf,
  pinnedTagIds,
  onLastRemoved,
}: Props): ReactNode => {
  const t = useTranslate();
  const id = useId();
  const cardsRef = useRef<HTMLDivElement>(null);
  const handles = useRef(new Map<string, DraftCardHandle>());
  const columns = COLUMNS[drafts.length] ?? "three";
  const style = draftShelf({ columns });

  const register = (draftId: string, handle: DraftCardHandle | null) => {
    if (handle === null) handles.current.delete(draftId);
    else handles.current.set(draftId, handle);
  };

  const focusAfterRemove = (draftId: string) => {
    const current = handles.current.get(draftId);

    if (current === undefined) return;

    const active = document.activeElement;

    if (
      active !== null &&
      active !== document.body &&
      !current.card.contains(active)
    ) {
      return;
    }

    const byCard = new Map<Element, DraftCardHandle>(
      [...handles.current.values()].map((handle) => [handle.card, handle]),
    );

    const ordered = [...(cardsRef.current?.children ?? [])].flatMap((node) => {
      const handle = byCard.get(node);

      return handle === undefined ? [] : [handle];
    });

    const index = ordered.indexOf(current);
    const neighbor = ordered[index + 1] ?? ordered[index - 1];

    if (neighbor === undefined) {
      onLastRemoved?.();
    } else {
      neighbor.focus();
    }
  };

  return (
    <Stack
      aria-labelledby={id}
      as="section"
      className="@container/drafts"
      gap={3}
    >
      <ListHeading
        aside={drafts.length > 1 ? t("articles.draftsOrder") : undefined}
        count={t("articles.count", { count: drafts.length })}
        id={id}
        title={t("articles.drafts")}
        year={false}
      />
      <div ref={cardsRef} className={style.cards()}>
        {drafts.map((draft) => (
          <DraftCard
            key={draft.id}
            draft={draft}
            href={hrefOf(draft.id)}
            pinnedTagIds={pinnedTagIds}
            register={register}
            wide={columns === "one"}
            onBeforeRemove={focusAfterRemove}
          />
        ))}
      </div>
    </Stack>
  );
};
