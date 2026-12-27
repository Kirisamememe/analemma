import { useToast } from "@analemma/ui/primitives/overlays";

import {
  type LoadedPageModule,
  pageModuleQueryKey,
} from "../editor/queries/page-module-query";
import { setPublication } from "../queries/page-module-actions";
import {
  PAGE_MODULES_QUERY_KEY,
  type PageModuleSummary,
} from "../queries/page-modules-query";

import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { useTranslate } from "@/i18n/use-translate";

const DONE = {
  Published: "pageModules.publishDone",
  Unpublished: "pageModules.unpublishDone",
} as const;

/** ページモジュールの公開と非公開を切り替え、結果を知らせて、一覧と編集の画面のデータを合わせる。 */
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

  const publication = useApiMutation({
    send: () => setPublication(api, { id, published: !published }),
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

      const { publishedAt, updatedAt } = result.page;

      await update<LoadedPageModule>(pageModuleQueryKey(id), (loaded) =>
        loaded._tag === "Succeeded"
          ? {
              ...loaded,
              data: {
                ...loaded.data,
                published: result.page.published,
                publishedAt,
                updatedAt,
              },
            }
          : loaded,
      );
      await refresh(PAGE_MODULES_QUERY_KEY);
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

  return {
    isPending: publication.isPending,
    toggle: (): void => {
      toast.close(failureToastId);
      publication.mutate();
    },
  };
};
