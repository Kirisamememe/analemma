import { useToast } from "@analemma/ui/primitives/overlays";

import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { unpublishArticle } from "@/features/articles/queries/article-actions";
import { useTranslate } from "@/i18n/use-translate";
import { ARTICLE_LISTS_KEY } from "@/queries/article-list-keys";
import { dropDraft, updateArticleLists } from "@/queries/articles-query";

type Options = {
  /** 非公開として保存する下書きの ID。 */
  readonly id: string;
  /** 知らせに出す下書きのタイトル。 */
  readonly title: string;
};

/** 下書きを非公開の記事として保存し、下書きの棚から外して、記事の一覧を取り直す。 */
export const useSaveDraftUnpublished = ({ id, title }: Options) => {
  const t = useTranslate();
  const toast = useToast();
  const failureToastId = `article-save-unpublished:${id}`;
  const cache = useApiCache();
  const { api } = useAppContext();

  const saving = useApiMutation({
    send: () => unpublishArticle(api, id),
    onSuccess: async ({ _tag }) => {
      if (_tag === "NotFound") {
        await cache.refresh(ARTICLE_LISTS_KEY);
        toast.show({
          id: failureToastId,
          tone: "danger",
          message: t("articles.gone", { title }),
        });

        return;
      }

      await updateArticleLists(cache, dropDraft(id)); // 先に外し、取り直した一覧でも残りの下書きの参照を保つ
      await cache.refresh(ARTICLE_LISTS_KEY);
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
