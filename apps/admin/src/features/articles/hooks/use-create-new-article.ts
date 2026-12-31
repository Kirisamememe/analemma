import { useToast } from "@analemma/ui/primitives/overlays";

import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { newSlugSuffix } from "@/features/articles/new-slug-suffix";
import { createNewArticle } from "@/features/articles/queries/create-new-article";
import { useTranslate } from "@/i18n/use-translate";
import { ALL_ARTICLES_KEY } from "@/queries/article-list-keys";

const CREATE_FAILED_TOAST_ID = "article-create"; // 記事を書くボタンは1つで、対象の記事を持たない

type Options = {
  /** 作った下書きの編集の画面を開く。 */
  readonly onCreated: (id: string) => void;
};

/** 初期値で新規の下書きを作り、編集の画面を開いて、下書きの一覧を取り直す。 */
export const useCreateNewArticle = ({ onCreated }: Options) => {
  const t = useTranslate();
  const toast = useToast();
  const { refresh } = useApiCache();
  const { api } = useAppContext();

  const creating = useApiMutation({
    send: () =>
      createNewArticle(api, {
        now: new Date(),
        title: t("articles.newArticleTitle"),
        suffix: newSlugSuffix(),
      }),
    onSuccess: async ({ id }) => {
      onCreated(id);
      await refresh(ALL_ARTICLES_KEY);
    },
    onError: () => {
      toast.show({
        id: CREATE_FAILED_TOAST_ID,
        tone: "danger",
        message: t("articles.createFailed"),
      });
    },
  });

  return {
    isPending: creating.isPending,
    create: () => {
      toast.close(CREATE_FAILED_TOAST_ID);
      creating.mutate();
    },
  };
};
