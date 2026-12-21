import { useState } from "react";

import { useAppContext } from "@/api/app-context";
import { useApiCache } from "@/api/server-state/server-state";
import {
  type ArticleDetail,
  articleQueryKey,
} from "@/features/articles/queries/article-query";
import { trackLeavingSave } from "@/features/articles/queries/leaving-saves";
import { publishEditedArticle } from "@/features/articles/queries/publish-edited-article";
import { saveDraft } from "@/features/articles/queries/save-draft";
import { updateArticle } from "@/features/articles/queries/update-article";
import { ARTICLE_BACKUPS } from "@/features/articles/saving/article-backup";
import {
  type ArticleSession,
  createArticleSession,
} from "@/features/articles/saving/create-article-session";
import {
  ARTICLES_QUERY_KEY,
  DRAFTS_QUERY_KEY,
} from "@/queries/article-list-keys";

/** 編集の作業を作るときに渡す値。 */
type SessionOptions = {
  /** 再開した書きかけを、ブラウザに残した日時。 */
  readonly restoredAt: string | null;
  /** ブラウザに残っていた書きかけを書いた日時(無いか読めなければ null)。 */
  readonly backupSavedAt: string | null;
  /** 保存先の方が新しく、保存を断られたときに呼ぶ関数。 */
  readonly onStale: () => void;
};

/** 開いた記事の書きかけを保存する、編集の作業を1つ作る。 */
export const useArticleSession = (
  article: ArticleDetail,
  { restoredAt, backupSavedAt, onStale }: SessionOptions,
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
      backupSavedAt,
      saveDraft: async (content, baseUpdatedAt) => {
        const result = await saveDraft(api, { id, ...content, baseUpdatedAt });

        if (result._tag === "Saved") void refresh(DRAFTS_QUERY_KEY); // 一覧へ戻った後に保存し終えても、下書きの棚を合わせる

        return result;
      },
      saveBackup: (content, { updatedAt: basedOn, seen }) =>
        backups.save(id, {
          value: { ...content, id, updatedAt: basedOn },
          seen,
        }),
      updateArticle: async (content, baseUpdatedAt) => {
        void refresh(ARTICLES_QUERY_KEY, "active"); // 応答の前に一覧へ戻ったときも、書き換える前の記事を出さない

        const result = await updateArticle(api, {
          id,
          ...content,
          baseUpdatedAt,
        });

        if (result._tag === "Saved") void refresh(ARTICLES_QUERY_KEY);

        return result;
      },
      publishArticle: () => publishEditedArticle(api, id),
      removeBackup: async (seen) =>
        (await backups.removeSeen(id, seen))._tag === "Removed",
      onLeftDraft: () => {
        void refresh(articleQueryKey(id));
      },
      onStale,
      onDraftChange: () => {
        void refresh(DRAFTS_QUERY_KEY, "active"); // 保存を待つ間に一覧へ戻ったときも、書き換える前の下書きを出さない
      },
      onRelease: (saving) => {
        void trackLeavingSave(api, saving);
      },
    });
  });

  return session;
};
