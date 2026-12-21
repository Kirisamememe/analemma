import { type ReactNode, useState } from "react";

import { DeleteArticleDialog } from "./delete-article-dialog";
import type { ArticleDeletion } from "./hooks/use-delete-article";
import { type DraftSummary, loadDrafts } from "./queries/articles-query";
import { DraftShelf } from "./ui/drafts/draft-shelf";
import { DraftShelfLoading } from "./ui/drafts/draft-shelf-loading";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { ErrorState } from "@/components/states/ui/error-state";
import { useTranslate } from "@/i18n/use-translate";
import { DRAFTS_QUERY_KEY } from "@/queries/article-list-keys";
import { loadTags, type Tag, tagsQueryKey } from "@/queries/tags-query";

const NO_DRAFTS: readonly DraftSummary[] = [];
const NO_TAGS: readonly Tag[] = [];

type Props = {
  /** 下書きを開く行き先を作る関数。 */
  hrefOf: (id: string) => string;
  /** 最後の下書きが棚から外れたときに focus を移す関数。 */
  onLastRemoved?: () => void;
};

/** 下書きを読み込み、あれば棚に並べる欄。 */
export const DraftsSection = ({ hrefOf, onLastRemoved }: Props): ReactNode => {
  const t = useTranslate();
  const { api } = useAppContext();
  const [deletion, setDeletion] = useState<ArticleDeletion>(); // 閉じても持ち、閉じる animation の間も出す
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [openCount, setOpenCount] = useState(0); // Dialog の key。前の記事の送信の状態を持ち越さない

  const drafts = useApiQuery({
    key: DRAFTS_QUERY_KEY,
    load: () => loadDrafts(api),
  });

  const tags = useApiQuery({ key: tagsQueryKey(), load: () => loadTags(api) });
  const tagList = tags._tag === "Loaded" ? tags.data.tags : NO_TAGS;

  const pinnedTagIds: ReadonlySet<string> = new Set(
    tagList.filter(({ pinned }) => pinned).map(({ id }) => id),
  );

  const rows = drafts._tag === "Loaded" ? drafts.data.drafts : NO_DRAFTS;
  const focusProps = onLastRemoved === undefined ? {} : { onLastRemoved };

  const askDelete = (
    { id, title }: DraftSummary,
    onBeforeRemove: () => void,
  ) => {
    setDeletion({
      id,
      title: title ?? t("articles.untitled"),
      status: "draft",
      onBeforeRemove,
    });
    setIsDeleteOpen(true);
    setOpenCount((count) => count + 1);
  };

  return (
    <>
      {drafts._tag === "Loading" && (
        <DraftShelfLoading label={t("ui.loading")} />
      )}
      {drafts._tag === "Failed" && (
        <ErrorState
          isRetrying={drafts.isRetrying}
          layout="inline"
          level={2}
          title={t("articles.draftsLoadFailed")}
          onRetry={drafts.retry}
        />
      )}
      {rows.length > 0 && (
        <DraftShelf
          drafts={rows}
          hrefOf={hrefOf}
          pinnedTagIds={pinnedTagIds}
          onDelete={askDelete}
          {...focusProps}
        />
      )}
      {deletion !== undefined && (
        <DeleteArticleDialog
          deletion={deletion}
          isOpen={isDeleteOpen}
          key={openCount}
          onClose={() => {
            setIsDeleteOpen(false);
          }}
        />
      )}
    </>
  );
};
