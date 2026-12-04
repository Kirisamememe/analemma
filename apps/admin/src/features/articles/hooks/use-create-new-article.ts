import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { newSlugSuffix } from "@/features/articles/new-slug-suffix";
import { DRAFTS_QUERY_KEY } from "@/features/articles/queries/articles-query";
import { createNewArticle } from "@/features/articles/queries/create-new-article";
import { useTranslate } from "@/i18n/use-translate";

/** 初期値で新規の下書きを作り、下書きの棚を取り直す。 */
export const useCreateNewArticle = () => {
  const t = useTranslate();
  const { refresh } = useApiCache();
  const { api } = useAppContext();

  return useApiMutation({
    send: () =>
      createNewArticle(api, {
        now: new Date(),
        title: t("articles.newArticleTitle"),
        suffix: newSlugSuffix,
      }),
    onSuccess: async ({ _tag }) => {
      if (_tag === "Created") await refresh(DRAFTS_QUERY_KEY);
    },
  });
};
