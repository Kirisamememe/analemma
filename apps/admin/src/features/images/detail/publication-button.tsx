import type { ReactNode } from "react";

import { usePublication } from "./hooks/use-publication";

import { ConfirmDialog } from "@/components/confirm-dialog/ui/confirm-dialog";
import { ViewerActionButton } from "@/features/images/ui/viewer/viewer-action-button";
import { useTranslate } from "@/i18n/use-translate";
import type { AdminImage } from "@/queries/image-query";

/** 公開と非公開を切り替えるボタンに渡す値。 */
type Props = {
  /** 別の画像を取得していて操作できないか。 */
  isDisabled?: boolean;
  /** 切り替える画像。 */
  image: AdminImage;
};

/** 押すと画像を公開するか、非公開にするボタン。 */
export const PublicationButton = ({
  image,
  isDisabled = false,
}: Props): ReactNode => {
  const t = useTranslate();
  const publication = usePublication(image, isDisabled);
  const isPublished = image.status === "published";

  return (
    <>
      <ViewerActionButton
        pendingLabel={t("ui.pending")}
        isPending={publication.isPending && !publication.isConfirming}
        onPress={publication.toggle}
        tone={isPublished ? "secondary" : "primary"}
      >
        {t(isPublished ? "imageDetail.unpublish" : "imageDetail.publish")}
      </ViewerActionButton>
      <ConfirmDialog
        confirmLabel={t("imageDetail.unpublish")}
        confirmTone="primary"
        isOpen={publication.isConfirming}
        isPending={publication.isPending}
        onCancel={publication.cancel}
        onConfirm={publication.unpublish}
        title={t("imageDetail.unpublishTitle", {
          title: image.title ?? t("imageDetail.untitled"),
        })}
      />
    </>
  );
};
