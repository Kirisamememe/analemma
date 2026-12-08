import { useState } from "react";

import { useAppContext } from "@/api/app-context";
import { useApiCache } from "@/api/server-state/server-state";
import {
  type ArticleDetail,
  articleQueryKey,
} from "@/features/articles/queries/article-query";
import { DRAFTS_QUERY_KEY } from "@/features/articles/queries/articles-query";
import { saveDraft } from "@/features/articles/queries/save-draft";
import { ARTICLE_BACKUPS } from "@/features/articles/saving/article-backup";
import {
  type ArticleSession,
  createArticleSession,
} from "@/features/articles/saving/create-article-session";

/** 開いた記事の書きかけを保存する、編集の作業を1つ作る。 */
export const useArticleSession = (
  article: ArticleDetail,
  restoredAt: string | null = null,
): ArticleSession => {
  const { api, localDatabase } = useAppContext();
  const { refresh } = useApiCache();

  const [session] = useState(() => {
    const backups = localDatabase.table(ARTICLE_BACKUPS);

    const { id, status, updatedAt } = article;

    return createArticleSession({
      place: status === "draft" ? "server" : "browser",
      updatedAt,
      restoredAt,
      saveDraft: async (content) => {
        const result = await saveDraft(api, { id, ...content });

        if (result._tag === "Saved") void refresh(DRAFTS_QUERY_KEY); // 一覧へ戻った後に保存し終えても、下書きの棚を合わせる

        return result;
      },
      saveBackup: (content, basedOn) =>
        backups.save(id, { ...content, id, updatedAt: basedOn }),
      onLeftDraft: () => {
        void refresh(articleQueryKey(id));
      },
    });
  });

  return session;
};
