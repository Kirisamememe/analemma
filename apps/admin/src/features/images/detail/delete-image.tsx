import { type ReactNode, useId } from "react";

import { HStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Dialog } from "@analemma/ui/primitives/overlays";
import { Text } from "@analemma/ui/typography";

import { useDeleteImage } from "./hooks/use-delete-image";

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
  const descriptionId = useId();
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
      <Dialog
        descriptionId={descriptionId}
        isOpen={deleting.isConfirming}
        isPending={deleting.isPending}
        onOpenChange={(open) => {
          if (!open) deleting.cancel();
        }}
        title={t("imageDetail.deleteTitle", { title: name })}
      >
        <Text id={descriptionId}>{t("imageDetail.deleteDescription")}</Text>
        <HStack gap={2} justify="end">
          <Button isDisabled={deleting.isPending} onPress={deleting.cancel}>
            {t("imageDetail.cancel")}
          </Button>
          <Button
            isDisabled={deleting.isGone}
            pendingLabel={t("ui.pending")}
            isPending={deleting.isPending}
            onPress={deleting.remove}
            tone="danger"
          >
            {t("imageDetail.confirmDelete")}
          </Button>
        </HStack>
      </Dialog>
    </>
  );
};
