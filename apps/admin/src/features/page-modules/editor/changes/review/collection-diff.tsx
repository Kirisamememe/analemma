import type { ReactNode } from "react";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { TextDiff } from "@/components/diff/ui/text-diff";
import { useTranslate } from "@/i18n/use-translate";
import { loadTags, tagsQueryKey } from "@/queries/tags-query";

/** 記事コレクションの違いに渡す値。 */
type Props = {
  /** 前に選んでいたタグの ID。 */
  before: string | null;
  /** 今選んでいるタグの ID。 */
  after: string | null;
};

/** 選んだ固定タグを、名前で比べて見せる。 */
export const CollectionDiff = ({ before, after }: Props): ReactNode => {
  const { api } = useAppContext();
  const t = useTranslate();
  const tags = useApiQuery({ key: tagsQueryKey(), load: () => loadTags(api) });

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
