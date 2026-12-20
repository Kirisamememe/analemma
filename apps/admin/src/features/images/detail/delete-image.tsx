import type { ReactNode } from "react";

import { useDeleteImage } from "./hooks/use-delete-image";

import { ConfirmDialog } from "@/components/confirm-dialog/ui/confirm-dialog";
import { ViewerActionButton } from "@/features/images/ui/viewer/viewer-action-button";
import { useTranslate } from "@/i18n/use-translate";

/** 画像を削除するボタンに渡す値。 */
type Props = {
  /** 別の画像を取得していて操作できないか。 */
  isDisabled?: boolean;
  /** 削除する画像の ID。 */
  id: string;
  /** 確かめるときに見せる名前(タイトルか、無題の画像)。 */
  name: string;
  /** 削除できたときに呼ぶ関数。 */
  onDeleted: (id: string) => void;
};

/** 押すと名前を見せて確かめ、画像を削除するボタン。 */
export const DeleteImage = ({
  isDisabled = false,
  id,
  name,
  onDeleted,
}: Props): ReactNode => {
  const t = useTranslate();
  const deleting = useDeleteImage({ id, name, isDisabled, onDeleted });

  return (
    <>
      <ViewerActionButton
        aria-label={t("imageDetail.delete")}
        icon="trash-2"
        pendingLabel={t("ui.pending")}
        isPending={deleting.isDeleting && !deleting.isConfirming}
        onPress={deleting.confirm}
      />
      <ConfirmDialog
        confirmLabel={t("imageDetail.confirmDelete")}
        description={t("imageDetail.deleteDescription")}
        isConfirmDisabled={deleting.isGone}
        isOpen={deleting.isConfirming}
        isPending={deleting.isPending}
        onCancel={deleting.cancel}
        onConfirm={deleting.remove}
        title={t("imageDetail.deleteTitle", { title: name })}
      />
    </>
  );
};
