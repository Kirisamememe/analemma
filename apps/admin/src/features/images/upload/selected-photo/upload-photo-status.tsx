import type { ReactNode } from "react";

import { Cluster, Text } from "@analemma/ui/layout";
import { Badge } from "@analemma/ui/primitives/badge";
import { Button } from "@analemma/ui/primitives/button";
import { Link } from "@analemma/ui/primitives/navigation";
import { Tooltip } from "@analemma/ui/primitives/overlays";

import type { PhotoUpload } from "../logic/photo-uploads";
import {
  retryAction,
  toProgressTone,
  toStatusLabel,
} from "../logic/upload-view";

import { useTranslate } from "@/i18n/use-translate";

type UploadPhotoStatusProps = {
  /** 選択中の写真。 */
  upload: PhotoUpload;
  /** 原稿の保存中は再送を止める。 */
  isSaving?: boolean;
  /** 失敗した写真の送信を再開する操作。 */
  retry: (id: number) => void;
  /** 送り直した後に focus を戻す操作。 */
  restore: (element: HTMLElement | null, upload: PhotoUpload) => void;
  /** 写真の詳細画面の行き先。 */
  imageHref: (id: string) => string;
};

/** 選択した写真の送信状態と、その写真に対する操作。 */
export const UploadPhotoStatus = ({
  upload,
  isSaving = false,
  retry,
  restore,
  imageHref,
}: UploadPhotoStatusProps): ReactNode => {
  const t = useTranslate();
  const action = retryAction(upload);

  return (
    <div
      ref={(element) => {
        restore(element, upload);
      }}
    >
      <Cluster align="center" gap={2} wrap={false}>
        {upload.imageId ? (
          <Link variant="forward" href={imageHref(upload.imageId)}>
            <Text as="span" truncate variant="label">
              {upload.file.name}
            </Text>
            <span className="sr-only">{t("imageUpload.showPhoto")}</span>
          </Link>
        ) : (
          <div className="min-w-0">
            <Text truncate variant="label">
              {upload.file.name}
            </Text>
          </div>
        )}
        <div className="shrink-0">
          <Badge variant="soft" tone={toProgressTone(upload.status)}>
            {t(toStatusLabel(upload.status))}
          </Badge>
        </div>
        {action !== "none" && (
          <Tooltip label={t("imageUpload.retry")}>
            <Button
              size="sm"
              tone="quiet"
              icon="rotate-cw"
              isDisabled={isSaving}
              pendingLabel={t("ui.pending")}
              isPending={action === "pending"}
              aria-label={t("imageUpload.retryPhoto", {
                name: upload.file.name,
              })}
              onPress={() => {
                retry(upload.id);
              }}
            />
          </Tooltip>
        )}
      </Cluster>
    </div>
  );
};
