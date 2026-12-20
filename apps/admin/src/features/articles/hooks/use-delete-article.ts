import { useToast } from "@analemma/ui/primitives/overlays";

import type { ApiOutputs } from "@/api/api-types";
import { useAppContext } from "@/api/app-context";
import type { ApiCache } from "@/api/server-state/api-cache";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { deleteArticle } from "@/features/articles/queries/article-actions";
import {
  ARTICLES_QUERY_KEY,
  DRAFTS_QUERY_KEY,
} from "@/features/articles/queries/articles-query";
import { ARTICLE_BACKUPS } from "@/features/articles/saving/article-backup";
import { useTranslate } from "@/i18n/use-translate";

type ArticlesOutput = ApiOutputs["admin"]["articles"]["list"];
type DraftsOutput = ApiOutputs["admin"]["articles"]["drafts"];

const LISTS = {
  articles: {
    key: ARTICLES_QUERY_KEY,
    drop: ({ update }: ApiCache, id: string) =>
      update<ArticlesOutput>(ARTICLES_QUERY_KEY, ({ articles }) => ({
        articles: articles.filter((item) => item.id !== id),
      })),
  },
  drafts: {
    key: DRAFTS_QUERY_KEY,
    drop: ({ update }: ApiCache, id: string) =>
      update<DraftsOutput>(DRAFTS_QUERY_KEY, ({ drafts }) => ({
        drafts: drafts.filter((item) => item.id !== id),
      })),
  },
} as const;

/** 削除してよいか確かめる、記事か下書き。 */
export type ArticleDeletion = {
  /** 記事か下書きの ID。 */
  readonly id: string;
  /** 確かめるときと知らせに出すタイトル。 */
  readonly title: string;
  /** 公開状態(載っている一覧も、これで決まる)。 */
  readonly status: "draft" | "unpublished" | "published";
  /** 一覧から外す直前に呼ぶ関数(focus の移し先を控えるのに使う)。 */
  readonly onBeforeRemove: () => void;
};

type Options = {
  /** 削除する記事か下書き。 */
  readonly deletion: ArticleDeletion;
  /** 確かめを開いているか。 */
  readonly isOpen: boolean;
  /** 確かめを閉じる関数。 */
  readonly onClose: () => void;
};

/** 確かめた記事か下書きを削除し、載っている一覧のキャッシュから外す。 */
export const useDeleteArticle = ({ deletion, isOpen, onClose }: Options) => {
  const { id, title, status, onBeforeRemove } = deletion;
  const { key, drop } = LISTS[status === "draft" ? "drafts" : "articles"];
  const t = useTranslate();
  const toast = useToast();
  const failureToastId = `article-delete:${id}`;
  const cache = useApiCache();
  const { api, localDatabase } = useAppContext();

  const deleting = useApiMutation({
    send: () => deleteArticle(api, id),
    onSuccess: async ({ _tag }) => {
      void localDatabase.table(ARTICLE_BACKUPS).remove(id); // 消せなくても知らせない。消した記事の書きかけを読む画面は無い
      onBeforeRemove();
      onClose();

      if (_tag === "NotFound") {
        await cache.refresh(key);
        toast.show({
          id: failureToastId,
          tone: "danger",
          message: t("articles.gone", { title }),
        });

        return;
      }

      await drop(cache, id);
      toast.show({
        tone: "success",
        message: t("articles.deleted", { title }),
      });
    },
    onError: () => {
      void cache.refresh(key); // 削除できてから応答だけが失敗したときも、一覧を合わせる
      toast.show({
        id: failureToastId,
        tone: "danger",
        message: t("articles.deleteFailed", { title }),
      });
    },
  });

  return {
    /** 削除を送っているか。 */
    isPending: deleting.isPending,
    /** 確かめたうえで削除を送る。 */
    remove: (): void => {
      if (!isOpen) return; // 閉じ始めた後に遅れて届いた押下では送らない

      toast.close(failureToastId);
      deleting.mutate();
    },
    /** 削除せずに確かめを閉じる。 */
    cancel: (): void => {
      toast.close(failureToastId);
      onClose();
    },
  };
};
