import { type ReactNode, useId } from "react";

import { Grid, VStack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";

import { ListHeading } from "../list-heading";
import { DraftCard } from "./draft-card";

import type { DraftSummary } from "@/features/articles/queries/articles-query";
import { useTranslate } from "@/i18n/use-translate";

const gridClassNames = {
  one: "",
  two: "@sm:grid-cols-2",
  three: "@sm:grid-cols-2 @md:grid-cols-3",
} as const;

const COLUMNS = ["one", "one", "two"] as const;

type Props = {
  /** 並べる下書き(最後に編集した順)。 */
  drafts: readonly DraftSummary[];
  /** 下書きを開く行き先を作る関数。 */
  hrefOf: (id: string) => string;
  /** 固定タグの ID の集合。 */
  pinnedTagIds: ReadonlySet<string>;
  /** 下書きを削除してよいか確かめる関数。 */
  onDelete: (draft: DraftSummary) => void;
};

/** 書きかけの記事を、ほかの記事より上にまとめて見せる棚。 */
export const DraftShelf = ({
  drafts,
  hrefOf,
  pinnedTagIds,
  onDelete,
}: Props): ReactNode => {
  const t = useTranslate();
  const id = useId();
  const columns = COLUMNS[drafts.length] ?? "three";

  return (
    <VStack aria-labelledby={id} as="section" gap={3}>
      <ListHeading
        aside={drafts.length > 1 ? t("articles.draftsOrder") : undefined}
        count={t("articles.count", { count: drafts.length })}
        id={id}
        title={t("articles.drafts")}
        year={false}
      />
      <Grid className={merge(gridClassNames[columns])} gap={3}>
        {drafts.map((draft) => (
          <DraftCard
            key={draft.id}
            draft={draft}
            href={hrefOf(draft.id)}
            pinnedTagIds={pinnedTagIds}
            wide={columns === "one"}
            onDelete={onDelete}
          />
        ))}
      </Grid>
    </VStack>
  );
};
