import { type ReactNode, useId } from "react";

import { tv } from "@analemma/ui/tv";

import { ListHeading } from "../list-heading";
import { DraftCard } from "./draft-card";

import type { DraftSummary } from "@/features/articles/queries/articles-query";
import { useTranslate } from "@/i18n/use-translate";

const draftShelf = tv({
  slots: {
    root: "@container/drafts flex flex-col gap-3",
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
};

/** 書きかけの記事を、ほかの記事より上にまとめて見せる棚。 */
export const DraftShelf = ({
  drafts,
  hrefOf,
  pinnedTagIds,
}: Props): ReactNode => {
  const t = useTranslate();
  const id = useId();
  const columns = COLUMNS[drafts.length] ?? "three";
  const style = draftShelf({ columns });

  return (
    <section aria-labelledby={id} className={style.root()}>
      <ListHeading
        aside={drafts.length > 1 ? t("articles.draftsOrder") : undefined}
        count={t("articleFilter.count", { count: drafts.length })}
        id={id}
        title={t("articles.drafts")}
        year={false}
      />
      <div className={style.cards()}>
        {drafts.map((draft) => (
          <DraftCard
            key={draft.id}
            draft={draft}
            href={hrefOf(draft.id)}
            pinnedTagIds={pinnedTagIds}
            wide={columns === "one"}
          />
        ))}
      </div>
    </section>
  );
};
