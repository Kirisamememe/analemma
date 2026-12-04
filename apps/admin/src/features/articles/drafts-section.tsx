import { type ReactNode, useMemo } from "react";

import { DRAFTS_QUERY_KEY, loadDrafts } from "./queries/articles-query";
import { DraftShelf } from "./ui/drafts/draft-shelf";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { ErrorState } from "@/components/states/ui/error-state";
import { useTranslate } from "@/i18n/use-translate";
import { loadTags, type Tag, tagsQueryKey } from "@/queries/tags-query";

const NO_TAGS: readonly Tag[] = [];

type Props = {
  /** 下書きを開く行き先を作る関数。 */
  hrefOf: (id: string) => string;
  /** 最後の下書きが棚から外れたときに focus を移す関数。 */
  onLastRemoved?: () => void;
};

/** 下書きがあるときだけ出す、下書きの棚。 */
export const DraftsSection = ({ hrefOf, onLastRemoved }: Props): ReactNode => {
  const t = useTranslate();
  const { api } = useAppContext();

  const drafts = useApiQuery({
    key: DRAFTS_QUERY_KEY,
    load: () => loadDrafts(api),
  });

  const tags = useApiQuery({ key: tagsQueryKey(), load: () => loadTags(api) });
  const tagList = tags._tag === "Loaded" ? tags.data.tags : NO_TAGS;

  const pinnedTagIds = useMemo(
    (): ReadonlySet<string> =>
      new Set(tagList.filter(({ pinned }) => pinned).map(({ id }) => id)),
    [tagList],
  );

  if (drafts._tag === "Failed") {
    return (
      <ErrorState
        isRetrying={drafts.isRetrying}
        layout="inline"
        level={2}
        title={t("articles.draftsLoadFailed")}
        onRetry={drafts.retry}
      />
    );
  }

  if (drafts._tag !== "Loaded" || drafts.data.drafts.length === 0) return null;

  return (
    <DraftShelf
      drafts={drafts.data.drafts}
      hrefOf={hrefOf}
      pinnedTagIds={pinnedTagIds}
      {...(onLastRemoved === undefined ? {} : { onLastRemoved })}
    />
  );
};
