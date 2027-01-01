import type { ReactNode } from "react";

import type { ImageEditor } from "./hooks/use-edit-image";

import { ConfirmDialog } from "@/components/confirm-dialog/ui/confirm-dialog";
import { useTranslate } from "@/i18n/use-translate";

/** 閉じる前と離れる前の確認の Dialog に渡す値。 */
type Props = Pick<ImageEditor, "confirmation" | "stay" | "discard">;

/** 保存していない変更を残して閉じる前と、保存の途中で離れる前に確かめる Dialog。 */
export const DiscardDialog = ({
  confirmation: { isOpen, whileSaving },
  stay,
  discard,
}: Props): ReactNode => {
  const t = useTranslate();

  const prompt = whileSaving
    ? {
        title: t("imageDetail.leavingWhileSaving"),
        description: t("imageDetail.savingWillContinue"),
        stay: t("imageDetail.waitForSave"),
        leave: t("imageDetail.leaveDuringSave"),
      }
    : {
        title: t("imageDetail.discardTitle"),
        description: t("imageDetail.discardDescription"),
        stay: t("imageDetail.continueEditing"),
        leave: t("imageDetail.discard"),
      };

  return (
    <ConfirmDialog
      cancelLabel={prompt.stay}
      confirmLabel={prompt.leave}
      confirmTone={whileSaving ? "secondary" : "danger"}
      description={prompt.description}
      isOpen={isOpen}
      onCancel={stay}
      onConfirm={discard}
      title={prompt.title}
    />
  );
};
