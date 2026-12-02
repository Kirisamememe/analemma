import { type ReactNode, use } from "react";

import { CountBadge } from "@analemma/ui/primitives/graphics";

import { MatchCountsContext } from "./match-counts-context";

import { useTranslate } from "@/i18n/use-translate";

type Props = {
  /** radio から読み上げる件数の ID。 */
  id: string;
  /** 枚数を表示する一致条件。 */
  match: "any" | "all";
};

/** この一致条件で表示する画像の枚数。 */
export const MatchCount = ({ id, match }: Props): ReactNode => {
  const t = useTranslate();
  const summary = use(MatchCountsContext);
  const count = summary?.counts?.[match];

  const description =
    count === undefined ? "" : t("imageFilter.count", { count });

  return (
    <CountBadge
      id={id}
      compact
      maximum={summary?.total}
      count={count}
      description={description}
    />
  );
};
