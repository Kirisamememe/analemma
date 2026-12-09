import { type ReactNode, useRef, useState } from "react";

import { HStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Dialog, useToast } from "@analemma/ui/primitives/overlays";
import { Text } from "@analemma/ui/typography";

import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { toastId } from "@/components/logic/toast-id";
import { deletePageModule } from "@/features/page-modules/editor/queries/delete-page-module";
import {
  PAGE_MODULES_QUERY_KEY,
  type PageModuleSummary,
} from "@/features/page-modules/queries/page-modules-query";
import { useTranslate } from "@/i18n/use-translate";

/** ページモジュールを削除するボタンに渡す値。 */
type Props = {
  /** 削除するページモジュール。 */
  page: Pick<PageModuleSummary, "id" | "title">;
  /** 削除できたときに呼ぶ関数。 */
  onDeleted: () => void;
  /** 確認を開いたときと閉じたときに呼ぶ関数。 */
  onOpenChange?: (open: boolean) => void;
  /** 削除のボタンを押せないか。 */
  isDisabled?: boolean;
};

/** 押すとタイトルを見せて確かめ、ページモジュールを削除するボタン。 */
export const DeletePageModule = ({
  page,
  onDeleted,
  onOpenChange,
  isDisabled = false,
}: Props): ReactNode => {
  const t = useTranslate();
  const toast = useToast();
  const failureToastId = toastId("delete-page-module", page.id);
  const { refresh } = useApiCache();
  const { api } = useAppContext();
  const [isOpen, setIsOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null); // 画面を閉じると null になる

  const deleting = useApiMutation({
    send: () => deletePageModule(api, page.id),
    onSuccess: async ({ _tag }) => {
      await refresh(PAGE_MODULES_QUERY_KEY); // 一覧に戻ったとき、消したページを出さない

      if (_tag === "Deleted") {
        toast.show({
          tone: "success",
          message: t("pageModules.deleted", { title: page.title }),
        });

        if (trigger.current !== null) onDeleted(); // 画面を閉じていたら、移った先の画面から動かさない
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

  const open = (): void => {
    deleting.reset(); // 開き直したら、前の送信の結果を消す
    setIsOpen(true);
    onOpenChange?.(true);
  };

  const close = (): void => {
    toast.close(failureToastId);
    setIsOpen(false);
    onOpenChange?.(false);
  };

  const submit = (): void => {
    if (!isOpen) return; // 閉じ始めた後に遅れて届いた押下では送らない

    toast.close(failureToastId);
    deleting.mutate();
  };

  return (
    <>
      <Button
        aria-label={t("pageModuleEditor.delete")}
        icon="trash-2"
        isDisabled={isDisabled}
        ref={trigger}
        onPress={open}
      />
      <Dialog
        isOpen={isOpen}
        isPending={deleting.isPending}
        onOpenChange={(isShown) => {
          if (!isShown) close();
        }}
        title={t("pageModules.deleteTitle", { title: page.title })}
      >
        <Text>{t("pageModules.deleteDescription")}</Text>
        <HStack gap={2} justify="end">
          <Button isDisabled={deleting.isPending} onPress={close}>
            {t("pageModules.cancel")}
          </Button>
          <Button
            isDisabled={deleting.data?._tag === "NotFound"}
            pendingLabel={t("ui.pending")}
            isPending={deleting.isPending}
            onPress={submit}
            tone="danger"
          >
            {t("pageModules.delete")}
          </Button>
        </HStack>
      </Dialog>
    </>
  );
};
