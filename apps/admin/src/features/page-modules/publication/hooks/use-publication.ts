import { useState } from "react";

import { useToast } from "@analemma/ui/primitives/overlays";

import { setPublication } from "../../queries/page-module-actions";
import {
  type LoadedPageModule,
  pageModuleQueryKey,
  pageModuleScope,
} from "../../queries/page-module-query";
import {
  PAGE_MODULES_QUERY_KEY,
  type PageModuleSummary,
} from "../../queries/page-modules-query";
import { PUBLISHED_VALUES_QUERY_KEY } from "../../queries/published-values-query";

import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { useTranslate } from "@/i18n/use-translate";

const DONE = {
  Published: "pageModules.publishDone",
  Unpublished: "pageModules.unpublishDone",
} as const;

/** ページモジュールの公開と非公開を、確かめてから切り替え、結果を知らせて、一覧と編集の画面のデータを合わせる。 */
export const usePublication = ({
  id,
  title,
  published,
}: Pick<PageModuleSummary, "id" | "title" | "published">) => {
  const t = useTranslate();
  const toast = useToast();
  const failureToastId = `page-module-publication:${id}`;
  const { refresh, update } = useApiCache();
  const { api } = useAppContext();

  const [question, setQuestion] = useState({
    isOpen: false,
    publishes: !published,
  });

  const publication = useApiMutation({
    scope: pageModuleScope(id),
    send: (publishes: boolean) =>
      setPublication(api, { id, published: publishes }),
    onSuccess: async (result) => {
      if (result._tag === "NotFound") {
        await refresh(PAGE_MODULES_QUERY_KEY);
        toast.show({
          id: failureToastId,
          tone: "danger",
          message: t("pageModules.gone", { title }),
        });

        return;
      }

      const { published: next, publishedAt } = result.page;

      await update<LoadedPageModule>(pageModuleQueryKey(id), (loaded) =>
        loaded._tag === "Succeeded"
          ? {
              ...loaded,
              data: { ...loaded.data, published: next, publishedAt },
            }
          : loaded,
      );
      await refresh(PAGE_MODULES_QUERY_KEY);
      await refresh(PUBLISHED_VALUES_QUERY_KEY); // 記事の載っている一覧には、公開中のものだけが入る
      toast.show({
        tone: "success",
        message: t(DONE[result._tag], { title }),
      });
    },
    onError: () => {
      void refresh(PAGE_MODULES_QUERY_KEY); // 変えられてから応答だけが失敗したときも、一覧を合わせる
      toast.show({
        id: failureToastId,
        tone: "danger",
        message: t("pageModules.publicationFailed", { title }),
      });
    },
  });

  const close = (): void => {
    setQuestion((asked) => ({ ...asked, isOpen: false })); // 閉じ終えるまで文言を変えない
  };

  return {
    /** 切り替えのリクエストを送信中か。 */
    isPending: publication.isPending,
    /** 確認の Dialog に出す内容。 */
    question,
    /** 切り替えてよいかを尋ねる。 */
    ask: (): void => {
      setQuestion({ isOpen: true, publishes: !published });
    },
    /** 切り替えずに閉じる。 */
    cancel: close,
    /** 閉じて、尋ねたとおりに切り替える。 */
    confirm: (): void => {
      if (!question.isOpen) return; // 閉じ始めた後に遅れて届いた押下では送らない

      close();
      toast.close(failureToastId);
      publication.mutate(question.publishes);
    },
  };
};
