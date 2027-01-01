import { useToast } from "@analemma/ui/primitives/overlays";

import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { deleteArticle } from "@/features/articles/queries/article-actions";
import {
  dropArticle,
  dropDraft,
  updateArticleLists,
} from "@/features/articles/queries/article-list-changes";
import { ARTICLE_BACKUPS } from "@/features/articles/saving/article-backup";
import { useTranslate } from "@/i18n/use-translate";
import {
  ALL_ARTICLES_KEY,
  ARTICLE_LISTS_KEY,
} from "@/queries/article-list-keys";
import { TAG_LISTS_KEY } from "@/queries/tags-query";

/** 削除してよいか確かめる、記事か下書き。 */
export type ArticleDeletion = {
  /** 記事か下書きの ID。 */
  readonly id: string;
  /** 確かめるときと知らせに出すタイトル。 */
  readonly title: string;
  /** 公開状態(載っている一覧も、これで決まる)。 */
  readonly status: "draft" | "unpublished" | "published";
};

type Options = {
  /** 削除する記事か下書き。 */
  readonly deletion: ArticleDeletion;
  /** 確認の Dialog を開いているか。 */
  readonly isOpen: boolean;
  /** 確認の Dialog を閉じる関数。 */
  readonly onClose: () => void;
};

/** 確かめた記事か下書きを削除し、載っている一覧のキャッシュから外す。 */
export const useDeleteArticle = ({ deletion, isOpen, onClose }: Options) => {
  const { id, title, status } = deletion;
  const t = useTranslate();
  const toast = useToast();
  const failureToastId = `article-delete:${id}`;
  const cache = useApiCache();
  const { api, localDatabase } = useAppContext();

  const deleting = useApiMutation({
    send: () => deleteArticle(api, id),
    onSuccess: async ({ _tag }) => {
      void localDatabase.table(ARTICLE_BACKUPS).remove(id); // 消せなくても知らせない。消した記事の書きかけを読む画面は無い
      onClose();

      void cache.refresh(TAG_LISTS_KEY); // 記事に付いていたタグの件数が減る

      if (_tag === "NotFound") {
        await cache.refresh(ARTICLE_LISTS_KEY);
        toast.show({
          id: failureToastId,
          tone: "danger",
          message: t("articles.gone", { title }),
        });

        return;
      }

      await (status === "draft"
        ? cache.update(ALL_ARTICLES_KEY, dropDraft(id))
        : updateArticleLists(cache, dropArticle(id)));

      toast.show({
        tone: "success",
        message: t("articles.deleted", { title }),
      });
    },
    onError: () => {
      void cache.refresh(ARTICLE_LISTS_KEY); // 削除できてから応答だけが失敗したときも、一覧を合わせる
      void cache.refresh(TAG_LISTS_KEY);
      toast.show({
        id: failureToastId,
        tone: "danger",
        message: t("articles.deleteFailed", { title }),
      });
    },
  });

  return {
    /** 削除のリクエストを送信中か。 */
    isPending: deleting.isPending,
    /** 確かめたうえで削除を送る。 */
    remove: (): void => {
      if (!isOpen) return; // 閉じ始めた後に遅れて届いた押下では送らない

      toast.close(failureToastId);
      deleting.mutate();
    },
    /** 削除せずに確認の Dialog を閉じる。 */
    cancel: (): void => {
      toast.close(failureToastId);
      onClose();
    },
  };
};
