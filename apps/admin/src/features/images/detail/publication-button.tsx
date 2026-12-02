import type { ReactNode } from "react";

import { Cluster } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Dialog } from "@analemma/ui/primitives/overlays";

import { usePublication } from "./hooks/use-publication";

import { useTranslate } from "@/i18n/use-translate";
import type { AdminImage } from "@/queries/image-query";

/** 公開と非公開を切り替えるボタンに渡す値。 */
type PublicationButtonProps = {
  /** 別の画像を取得していて操作できないか。 */
  isDisabled?: boolean;
  /** 切り替える画像。 */
  image: AdminImage;
};

/** 押すと画像を公開するか、非公開にするボタン。 */
export const PublicationButton = ({
  image,
  isDisabled = false,
}: PublicationButtonProps): ReactNode => {
  const t = useTranslate();
  const publication = usePublication(image, isDisabled);
  const isPublished = image.status === "published";

  return (
    <>
      <Button
        size="sm-to-md"
        pendingLabel={t("ui.pending")}
        isPending={publication.isPending && !publication.isConfirming}
        onPress={publication.toggle}
        tone={isPublished ? "secondary" : "primary"}
      >
        {t(isPublished ? "imageDetail.unpublish" : "imageDetail.publish")}
      </Button>
      <Dialog
        isOpen={publication.isConfirming}
        isPending={publication.isPending}
        onOpenChange={(open) => {
          if (!open) publication.cancel();
        }}
        title={t("imageDetail.unpublishTitle", {
          title: image.title ?? t("imageDetail.untitled"),
        })}
      >
        <Cluster gap={2} justify="end">
          <Button
            isDisabled={publication.isPending}
            onPress={publication.cancel}
          >
            {t("imageDetail.cancel")}
          </Button>
          <Button
            pendingLabel={t("ui.pending")}
            isPending={publication.isPending}
            onPress={publication.unpublish}
            tone="primary"
          >
            {t("imageDetail.unpublish")}
          </Button>
        </Cluster>
      </Dialog>
    </>
  );
};
