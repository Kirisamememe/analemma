import { type ReactNode, useId, useRef } from "react";

import { Grid, VStack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";

import { ListHeading } from "../list-heading";
import { DraftCard, type DraftCardHandle } from "./draft-card";

import type { DraftSummary } from "@/features/articles/queries/articles-query";
import { useTranslate } from "@/i18n/use-translate";

const gridClassNames = {
  one: "",
  two: "@sm:grid-cols-2",
  three: "@sm:grid-cols-2 @md:grid-cols-3",
} as const;

const COLUMNS = ["one", "one", "two"] as const;

/** 削除して棚から外れるカードと、focus の移し先。 */
type DeletedCard =
  | {
      /** 削除した下書きの ID。 */
      readonly id: string;
      /** 次(末尾なら前)のカード。 */
      readonly neighbor: DraftCardHandle | undefined;
    }
  | undefined;

type Props = {
  /** 並べる下書き(最後に編集した順)。 */
  drafts: readonly DraftSummary[];
  /** 下書きを開く行き先を作る関数。 */
  hrefOf: (id: string) => string;
  /** 固定タグの ID の集合。 */
  pinnedTagIds: ReadonlySet<string>;
  /** 下書きを削除してよいか確かめる関数(棚から外す直前に呼ぶ関数も渡す)。 */
  onDelete: (draft: DraftSummary, onBeforeRemove: () => void) => void;
  /** 最後の下書きが外れたときに focus を移す関数。 */
  onLastRemoved?: () => void;
};

/** 書きかけの記事を、ほかの記事より上にまとめて見せる棚。 */
export const DraftShelf = ({
  drafts,
  hrefOf,
  pinnedTagIds,
  onDelete,
  onLastRemoved,
}: Props): ReactNode => {
  const t = useTranslate();
  const id = useId();
  const cardsRef = useRef<HTMLDivElement>(null);
  const handles = useRef(new Map<string, DraftCardHandle>());
  const deleted = useRef<DeletedCard>(undefined);
  const columns = COLUMNS[drafts.length] ?? "three";

  const focusNeighbor = (neighbor: DraftCardHandle | undefined) => {
    if (neighbor === undefined) {
      onLastRemoved?.();
    } else {
      neighbor.focus();
    }
  };

  const register = (draftId: string, handle: DraftCardHandle | null) => {
    if (handle !== null) {
      handles.current.set(draftId, handle);

      return;
    }

    handles.current.delete(draftId);

    if (deleted.current?.id !== draftId) return;

    queueMicrotask(() => {
      if (handles.current.has(draftId)) return;

      const neighbor = deleted.current?.neighbor;
      deleted.current = undefined;
      focusNeighbor(neighbor);
    });
  };

  const neighborOf = (current: DraftCardHandle) => {
    const byCard = new Map<Element, DraftCardHandle>(
      [...handles.current.values()].map((handle) => [handle.card, handle]),
    );

    const ordered = [...(cardsRef.current?.children ?? [])].flatMap((node) => {
      const handle = byCard.get(node);

      return handle === undefined ? [] : [handle];
    });

    const index = ordered.indexOf(current);

    return ordered[index + 1] ?? ordered[index - 1];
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

    focusNeighbor(neighborOf(current));
  };

  const focusAfterDelete = (draftId: string) => {
    const current = handles.current.get(draftId);

    if (current === undefined) return;

    deleted.current = { id: draftId, neighbor: neighborOf(current) };
  };

  const askDelete = (draft: DraftSummary) => {
    onDelete(draft, () => {
      focusAfterDelete(draft.id);
    });
  };

  return (
    <VStack aria-labelledby={id} as="section" gap={3}>
      <ListHeading
        aside={drafts.length > 1 ? t("articles.draftsOrder") : undefined}
        count={t("articles.count", { count: drafts.length })}
        id={id}
        title={t("articles.drafts")}
        year={false}
      />
      <Grid className={merge(gridClassNames[columns])} gap={3} ref={cardsRef}>
        {drafts.map((draft) => (
          <DraftCard
            key={draft.id}
            draft={draft}
            href={hrefOf(draft.id)}
            pinnedTagIds={pinnedTagIds}
            register={register}
            wide={columns === "one"}
            onBeforeRemove={focusAfterRemove}
            onDelete={askDelete}
          />
        ))}
      </Grid>
    </VStack>
  );
};
