import type { ReactNode } from "react";

import { TextDiff } from "@analemma/ui/patterns/diff";

import { useTags } from "@/components/tags/hooks/use-tags";
import { useTranslate } from "@/i18n/use-translate";

/** 記事コレクションの違いを見せる部品に渡す値。 */
type Props = {
  /** 前に選んでいたタグの ID。 */
  before: string | null;
  /** 今選んでいるタグの ID。 */
  after: string | null;
};

/** 選んだ固定タグを、名前で比べて見せる。 */
export const CollectionDiff = ({ before, after }: Props): ReactNode => {
  const t = useTranslate();
  const tags = useTags("articles");

  const nameOf = (id: string | null): string => {
    if (id === null) return "";

    if (tags._tag === "Loading") return t("ui.loading");

    const all = tags._tag === "Loaded" ? tags.data.tags : [];

    return (
      all.find((tag) => tag.id === id)?.name ??
      t("pageModuleEditor.collection.missingName")
    );
  };

  return (
    <TextDiff
      after={nameOf(after)}
      before={nameOf(before)}
      emptyLabel={t("pageModuleEditor.review.empty")}
    />
  );
};
