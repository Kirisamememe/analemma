import { type RefObject, useState } from "react";

import { useToast } from "@analemma/ui/primitives/overlays";

import { deletePageModule } from "../../queries/delete-page-module";

import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import {
  PAGE_MODULES_QUERY_KEY,
  type PageModuleSummary,
} from "@/features/page-modules/queries/page-modules-query";
import { useTranslate } from "@/i18n/use-translate";

/** ページモジュールの削除に渡す値。 */
export type PageDeletionOptions = {
  /** 削除するページモジュール。 */
  readonly page: Pick<PageModuleSummary, "id" | "title">;
  /** 削除を始めた画面の要素の ref(画面を閉じると null になる)。 */
  readonly screen: RefObject<HTMLElement | null>;
  /** 削除できたときに呼ぶ関数。 */
  readonly onDeleted: () => void;
};

/** ページモジュールを、確かめてから削除し、結果を知らせて、一覧のデータを合わせる。 */
export const usePageDeletion = ({
  page,
  screen,
  onDeleted,
}: PageDeletionOptions) => {
  const t = useTranslate();
  const toast = useToast();
  const failureToastId = `delete-page-module:${page.id}`;
  const { refresh } = useApiCache();
  const { api } = useAppContext();
  const [isOpen, setIsOpen] = useState(false);

  const deleting = useApiMutation({
    send: () => deletePageModule(api, page.id),
    onSuccess: async ({ _tag }) => {
      await refresh(PAGE_MODULES_QUERY_KEY); // 一覧に戻ったとき、消したページを出さない

      if (_tag === "Deleted") {
        toast.show({
          tone: "success",
          message: t("pageModules.deleted", { title: page.title }),
        });

        if (screen.current !== null) onDeleted(); // 画面を閉じていたら、移った先の画面から動かさない
      } else {
        toast.show({
          id: failureToastId,
          tone: "danger",
          message: t("pageModuleEditor.pageGone"),
        });
      }
    },
    onError: () => {
      toast.show({
        id: failureToastId,
        tone: "danger",
        message: t("pageModules.deleteFailed"),
      });
      void refresh(PAGE_MODULES_QUERY_KEY); // 削除できてから応答だけが失敗したときも、一覧を合わせる
    },
  });

  return {
    /** 確かめの Dialog を開いているか。 */
    isOpen,
    /** 削除を送っているか。 */
    isPending: deleting.isPending,
    /** もう消えていて、削除を送れないか。 */
    isGone: deleting.data?._tag === "NotFound",
    /** 削除してよいかを尋ねる。 */
    ask: (): void => {
      deleting.reset(); // 開き直したら、前の送信の結果を消す
      setIsOpen(true);
    },
    /** 削除せずに閉じる。 */
    cancel: (): void => {
      toast.close(failureToastId);
      setIsOpen(false);
    },
    /** 削除を送る。 */
    confirm: (): void => {
      if (!isOpen) return; // 閉じ始めた後に遅れて届いた押下では送らない

      toast.close(failureToastId);
      deleting.mutate();
    },
  };
};
