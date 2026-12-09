import { useToast } from "@analemma/ui/primitives/overlays";

import type { ApiOutputs } from "@/api/api-types";
import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { toastId } from "@/components/logic/toast-id";
import { unpublishArticle } from "@/features/articles/queries/article-actions";
import {
  ARTICLES_QUERY_KEY,
  DRAFTS_QUERY_KEY,
} from "@/features/articles/queries/articles-query";
import { useTranslate } from "@/i18n/use-translate";

type DraftsOutput = ApiOutputs["admin"]["articles"]["drafts"];

type Options = {
  /** 非公開として保存する下書きの ID。 */
  readonly id: string;
  /** 知らせに出す下書きのタイトル。 */
  readonly title: string;
  /** 下書きを棚から外す直前に呼ぶ関数(focus の退避に使う)。 */
  readonly onBeforeRemove?: () => void;
};

/** 下書きを非公開の記事として保存し、棚のキャッシュと記事の一覧をそろえる。 */
export const useSaveDraftUnpublished = ({
  id,
  title,
  onBeforeRemove,
}: Options) => {
  const t = useTranslate();
  const toast = useToast();
  const failureToastId = toastId("article-save-unpublished", id);
  const { refresh, update } = useApiCache();
  const { api } = useAppContext();

  const saving = useApiMutation({
    send: () => unpublishArticle(api, id),
    onSuccess: async ({ _tag }) => {
      if (_tag === "NotFound") {
        onBeforeRemove?.();
        await refresh(DRAFTS_QUERY_KEY);
        toast.show({
          id: failureToastId,
          tone: "danger",
          message: t("articles.gone", { title }),
        });

        return;
      }

      await refresh(ARTICLES_QUERY_KEY);
      onBeforeRemove?.();
      await update<DraftsOutput>(DRAFTS_QUERY_KEY, ({ drafts }) => ({
        drafts: drafts.filter((item) => item.id !== id),
      }));
      toast.show({
        tone: "success",
        message: t("articles.savedUnpublished", { title }),
      });
    },
    onError: () => {
      void Promise.all([
        refresh(DRAFTS_QUERY_KEY),
        refresh(ARTICLES_QUERY_KEY),
      ]); // 保存してから応答だけが失敗したときも、一覧を合わせる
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
