import { type ReactNode, useState } from "react";

import { DeleteArticleDialog } from "./delete-article-dialog";
import type { ArticleDeletion } from "./hooks/use-delete-article";
import { DraftShelf } from "./ui/drafts/draft-shelf";
import { DraftShelfLoading } from "./ui/drafts/draft-shelf-loading";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { useTranslate } from "@/i18n/use-translate";
import { ALL_ARTICLES_KEY } from "@/queries/article-list-keys";
import { type DraftSummary, loadAllArticles } from "@/queries/articles-query";
import { loadTags, type Tag, tagsQueryKey } from "@/queries/tags-query";

const NO_DRAFTS: readonly DraftSummary[] = [];
const NO_TAGS: readonly Tag[] = [];

type Props = {
  /** 下書きを開く行き先を作る関数。 */
  hrefOf: (id: string) => string;
};

/** 下書きを読み込み、あれば棚に並べる欄。 */
export const DraftsSection = ({ hrefOf }: Props): ReactNode => {
  const t = useTranslate();
  const { api } = useAppContext();
  const [deletion, setDeletion] = useState<ArticleDeletion>(); // 閉じても持ち、閉じる animation の間も出す
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [openCount, setOpenCount] = useState(0); // Dialog の key。前の記事の送信の状態を持ち越さない

  const lists = useApiQuery({
    key: ALL_ARTICLES_KEY,
    load: () => loadAllArticles(api),
  });

  const tags = useApiQuery({ key: tagsQueryKey(), load: () => loadTags(api) });
  const tagList = tags._tag === "Loaded" ? tags.data.tags : NO_TAGS;

  const pinnedTagIds: ReadonlySet<string> = new Set(
    tagList.filter(({ pinned }) => pinned).map(({ id }) => id),
  );

  const rows = lists._tag === "Loaded" ? lists.data.drafts : NO_DRAFTS;

  const askDelete = ({ id, title }: DraftSummary) => {
    setDeletion({
      id,
      title: title ?? t("articles.untitled"),
      status: "draft",
    });
    setIsDeleteOpen(true);
    setOpenCount((count) => count + 1);
  };

  return (
    <>
      {lists._tag === "Loading" && <DraftShelfLoading />}
      {rows.length > 0 && (
        <DraftShelf
          drafts={rows}
          hrefOf={hrefOf}
          pinnedTagIds={pinnedTagIds}
          onDelete={askDelete}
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
