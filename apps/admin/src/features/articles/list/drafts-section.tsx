import { type ReactNode, useState } from "react";

import { DeleteArticleDialog } from "./delete-article-dialog";
import { DraftItem } from "./draft-item";
import type { ArticleDeletion } from "./hooks/use-delete-article";
import { usePinnedTagIds } from "./hooks/use-pinned-tag-ids";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { DraftShelf } from "@/features/articles/ui/drafts/draft-shelf";
import { DraftShelfLoading } from "@/features/articles/ui/drafts/draft-shelf-loading";
import { useTranslate } from "@/i18n/use-translate";
import { ALL_ARTICLES_KEY } from "@/queries/article-list-keys";
import { type DraftSummary, loadAllArticles } from "@/queries/articles-query";

const NO_DRAFTS: readonly DraftSummary[] = [];

type Props = {
  /** 下書きを開く行き先を作る関数。 */
  hrefOf: (id: string) => string;
};

/** 下書きを読み込み、あれば一覧に並べる欄。 */
export const DraftsSection = ({ hrefOf }: Props): ReactNode => {
  const t = useTranslate();
  const { api } = useAppContext();
  const [deletion, setDeletion] = useState<ArticleDeletion>(); // Dialog を閉じても値を残し、閉じる animation の間も表示する
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [openCount, setOpenCount] = useState(0); // Dialog の key。前の記事の送信の状態を持ち越さない

  const lists = useApiQuery({
    key: ALL_ARTICLES_KEY,
    load: () => loadAllArticles(api),
  });

  const pinnedTagIds = usePinnedTagIds();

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
        <DraftShelf count={rows.length}>
          {rows.map((draft) => (
            <DraftItem
              key={draft.id}
              draft={draft}
              href={hrefOf(draft.id)}
              pinnedTagIds={pinnedTagIds}
              wide={rows.length === 1}
              onDelete={askDelete}
            />
          ))}
        </DraftShelf>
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
