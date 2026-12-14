import { useState } from "react";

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

type Options = {
  /** 削除する記事か下書きの ID。 */
  readonly id: string;
  /** 知らせに出すタイトル。 */
  readonly title: string;
  /** 載っている一覧(記事の一覧か、下書きの棚)。 */
  readonly list: keyof typeof LISTS;
  /** 一覧から外す直前に呼ぶ関数(focus の退避に使う)。 */
  readonly onBeforeRemove?: () => void;
};

/** 確かめてから記事か下書きを削除し、載っている一覧のキャッシュから外す。 */
export const useDeleteArticle = ({
  id,
  title,
  list,
  onBeforeRemove,
}: Options) => {
  const t = useTranslate();
  const toast = useToast();
  const failureToastId = `article-delete:${id}`;
  const cache = useApiCache();
  const { api, localDatabase } = useAppContext();
  const [isConfirming, setIsConfirming] = useState(false);

  const deleting = useApiMutation({
    send: () => deleteArticle(api, id),
    onSuccess: async ({ _tag }) => {
      void localDatabase.table(ARTICLE_BACKUPS).remove(id); // 消せなくても知らせない。消した記事の書きかけを読む画面は無い
      onBeforeRemove?.();

      if (_tag === "NotFound") {
        setIsConfirming(false);
        await cache.refresh(LISTS[list].key);
        toast.show({
          id: failureToastId,
          tone: "danger",
          message: t("articles.gone", { title }),
        });

        return;
      }

      await LISTS[list].drop(cache, id);
      toast.show({
        tone: "success",
        message: t("articles.deleted", { title }),
      });
    },
    onError: () => {
      void cache.refresh(LISTS[list].key); // 削除できてから応答だけが失敗したときも、一覧を合わせる
      toast.show({
        id: failureToastId,
        tone: "danger",
        message: t("articles.deleteFailed", { title }),
      });
    },
  });

  return {
    /** 確かめを開いているか。 */
    isConfirming,
    /** 削除を送っているか。 */
    isPending: deleting.isPending,
    /** 確かめを開く。 */
    confirm: (): void => {
      setIsConfirming(true);
    },
    /** 確かめたうえで削除を送る。 */
    remove: (): void => {
      if (!isConfirming) return; // 閉じ始めた後に遅れて届いた押下では送らない

      toast.close(failureToastId);
      deleting.mutate();
    },
    /** 確かめを閉じる。 */
    cancel: (): void => {
      toast.close(failureToastId);
      setIsConfirming(false);
    },
  };
};
