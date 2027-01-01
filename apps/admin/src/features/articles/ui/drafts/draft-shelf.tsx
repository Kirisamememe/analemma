import { type ReactNode, useId } from "react";

import { Grid, VStack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";

import { ListHeading } from "../list-heading";

import { useTranslate } from "@/i18n/use-translate";

const gridClassNames = {
  one: "",
  two: "@sm:grid-cols-2",
  three: "@sm:grid-cols-2 @md:grid-cols-3",
} as const;

const COLUMNS = ["one", "one", "two"] as const;

type Props = {
  /** 並べる下書きの数。 */
  count: number;
  /** 下書きのカード(最後に編集した順)。 */
  children: ReactNode;
};

/** 書きかけの記事を、ほかの記事より上にまとめて見せる、下書きの一覧。 */
export const DraftShelf = ({ count, children }: Props): ReactNode => {
  const t = useTranslate();
  const id = useId();
  const columns = COLUMNS[count] ?? "three";

  return (
    <VStack aria-labelledby={id} as="section" gap={3}>
      <ListHeading
        aside={count > 1 ? t("articles.draftsOrder") : undefined}
        count={t("articles.count", { count })}
        id={id}
        title={t("articles.drafts")}
        year={false}
      />
      <Grid className={merge(gridClassNames[columns])} gap={3}>
        {children}
      </Grid>
    </VStack>
  );
};
