import { useToast } from "@analemma/ui/primitives/overlays";

import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { unpublishArticle } from "@/features/articles/queries/article-actions";
import { moveDraftToArticles } from "@/features/articles/queries/article-list-changes";
import { useTranslate } from "@/i18n/use-translate";
import {
  ALL_ARTICLES_KEY,
  ARTICLE_LISTS_KEY,
  LISTED_ARTICLES_KEY,
} from "@/queries/article-list-keys";

type Options = {
  /** 非公開として保存する下書きの ID。 */
  readonly id: string;
  /** 知らせに出す下書きのタイトル。 */
  readonly title: string;
};

/** 下書きを非公開の記事として保存し、取得済みの一覧で下書きから記事に移す。 */
export const useSaveDraftUnpublished = ({ id, title }: Options) => {
  const t = useTranslate();
  const toast = useToast();
  const failureToastId = `article-save-unpublished:${id}`;
  const cache = useApiCache();
  const { api } = useAppContext();

  const saving = useApiMutation({
    send: () => unpublishArticle(api, id),
    onSuccess: async (result) => {
      if (result._tag === "NotFound") {
        await cache.refresh(ARTICLE_LISTS_KEY);
        toast.show({
          id: failureToastId,
          tone: "danger",
          message: t("articles.gone", { title }),
        });

        return;
      }

      await cache.update(ALL_ARTICLES_KEY, moveDraftToArticles(result.article));
      void cache.refresh(LISTED_ARTICLES_KEY); // 下書きを含まない一覧には、移す元の下書き(カバーを持つ)が無いので取り直す
      toast.show({
        tone: "success",
        message: t("articles.savedUnpublished", { title }),
      });
    },
    onError: () => {
      void cache.refresh(ARTICLE_LISTS_KEY); // 保存してから応答だけが失敗したときも、一覧を合わせる
      toast.show({
        id: failureToastId,
        tone: "danger",
        message: t("articles.saveUnpublishedFailed", { title }),
      });
    },
  });

  return {
    isPending: saving.isPending,
    save: () => {
      toast.close(failureToastId);
      saving.mutate();
    },
  };
};
