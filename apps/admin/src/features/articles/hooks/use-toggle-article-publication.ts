import { useToast } from "@analemma/ui/primitives/overlays";

import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import {
  publishArticle,
  type PublicationResult,
  unpublishArticle,
} from "@/features/articles/queries/article-actions";
import { updateArticleLists } from "@/features/articles/queries/article-list-changes";
import { useTranslate } from "@/i18n/use-translate";
import { ARTICLE_LISTS_KEY } from "@/queries/article-list-keys";

const DONE = {
  Published: "articles.publishDone",
  Unpublished: "articles.unpublishDone",
} as const;

type Options = {
  /** 公開状態を切り替える記事の ID。 */
  readonly id: string;
  /** 知らせに出す記事のタイトル。 */
  readonly title: string;
  /** 現在公開しているか。 */
  readonly published: boolean;
};

/** 記事の公開・非公開を切り替え、一覧のキャッシュを更新する。 */
export const useToggleArticlePublication = ({
  id,
  title,
  published,
}: Options) => {
  const t = useTranslate();
  const toast = useToast();
  const failureToastId = `article-publication:${id}`;
  const cache = useApiCache();
  const { api } = useAppContext();

  const publication = useApiMutation({
    send: (): Promise<PublicationResult<"Published" | "Unpublished">> =>
      published ? unpublishArticle(api, id) : publishArticle(api, id),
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

      const { article } = result;

      await updateArticleLists(cache, (lists) => ({
        ...lists,
        articles: lists.articles.map((item) =>
          item.id === id ? { ...article, cover: item.cover } : item,
        ),
      }));

      toast.show({
        tone: "success",
        message: t(DONE[result._tag], { title }),
      });
    },
    onError: () => {
      void cache.refresh(ARTICLE_LISTS_KEY); // 変えてから応答だけが失敗したときも、一覧を合わせる
      toast.show({
        id: failureToastId,
        tone: "danger",
        message: t("articles.publicationFailed", { title }),
      });
    },
  });

  return {
    isPending: publication.isPending,
    toggle: () => {
      toast.close(failureToastId);
      publication.mutate();
    },
  };
};
