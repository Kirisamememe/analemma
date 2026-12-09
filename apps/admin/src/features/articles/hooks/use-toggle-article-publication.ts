import { useToast } from "@analemma/ui/primitives/overlays";

import type { ApiOutputs } from "@/api/api-types";
import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { toastId } from "@/components/logic/toast-id";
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
  /** 公開状態の反映直前に呼ぶ関数(反映後に focus を戻す関数を返す)。 */
  readonly onBeforeChange?: () => (() => void) | undefined;
};

/** 記事の公開・非公開を切り替え、一覧のキャッシュを更新する。 */
export const useToggleArticlePublication = ({
  id,
  title,
  published,
  onBeforeChange,
}: Options) => {
  const t = useTranslate();
  const toast = useToast();
  const failureToastId = toastId("article-publication", id);
  const { refresh, update } = useApiCache();
  const { api } = useAppContext();

  const publication = useApiMutation({
    send: (): Promise<PublicationResult<"Published" | "Unpublished">> =>
      published ? unpublishArticle(api, id) : publishArticle(api, id),
    onSuccess: async (result) => {
      const restore = onBeforeChange?.();

      if (result._tag === "NotFound") {
        await refresh(ARTICLES_QUERY_KEY);
        restore?.();
        toast.show({
          id: failureToastId,
          tone: "danger",
          message: t("articles.gone", { title }),
        });

        return;
      }

      const { article } = result;

      await update<ArticlesOutput>(ARTICLES_QUERY_KEY, ({ articles }) => ({
        articles: articles.map((item) =>
          item.id === id ? { ...article, cover: item.cover } : item,
        ),
      }));

      restore?.();
      toast.show({
        tone: "success",
        message: t(DONE[result._tag], { title }),
      });
    },
    onError: () => {
      void refresh(ARTICLES_QUERY_KEY); // 変えてから応答だけが失敗したときも、一覧を合わせる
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
