import {
  useFailureToast,
  useShowToast,
} from "@analemma/ui/primitives/overlays";

import type { ApiOutputs } from "@/api/api-types";
import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import {
  publishArticle,
  type PublicationResult,
  unpublishArticle,
} from "@/features/articles/queries/article-actions";
import { ARTICLES_QUERY_KEY } from "@/features/articles/queries/articles-query";
import { useTranslate } from "@/i18n/use-translate";

type ArticlesOutput = ApiOutputs["admin"]["articles"]["list"];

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
  /** 記事がもう無く行が外れる直前に呼ぶ関数(focus の退避に使う)。 */
  readonly onBeforeRemove?: () => void;
};

/** 記事の公開・非公開を切り替え、一覧のキャッシュを更新する。 */
export const useToggleArticlePublication = ({
  id,
  title,
  published,
  onBeforeRemove,
}: Options) => {
  const t = useTranslate();
  const showToast = useShowToast();
  const failure = useFailureToast(id);
  const { refresh, update } = useApiCache();
  const { api } = useAppContext();

  const publication = useApiMutation({
    send: (): Promise<PublicationResult<"Published" | "Unpublished">> =>
      published ? unpublishArticle(api, id) : publishArticle(api, id),
    onSuccess: async (result) => {
      if (result._tag === "NotFound") {
        onBeforeRemove?.();
        await refresh(ARTICLES_QUERY_KEY);
        failure.show(t("articles.gone", { title }));

        return;
      }

      const { article } = result;

      if (article.status !== "draft") {
        const nextStatus = article.status;

        await update<ArticlesOutput>(ARTICLES_QUERY_KEY, ({ articles }) => ({
          articles: articles.map((item) =>
            item.id === id
              ? { ...article, status: nextStatus, cover: item.cover }
              : item,
          ),
        }));
      }

      showToast({
        tone: "success",
        message: t(DONE[result._tag], { title }),
      });
    },
    onError: () => {
      void refresh(ARTICLES_QUERY_KEY); // 変えてから応答だけが失敗したときも、一覧を合わせる
      failure.show(t("articles.publicationFailed", { title }));
    },
  });

  return {
    isPending: publication.isPending,
    toggle: () => {
      failure.close();
      publication.mutate();
    },
  };
};
