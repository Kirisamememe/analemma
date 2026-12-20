import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";
import { Badge } from "@analemma/ui/primitives/badge";
import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";
import { Link } from "@analemma/ui/primitives/navigation";
import { Tooltip } from "@analemma/ui/primitives/overlays";
import { VisuallyHidden } from "@analemma/ui/primitives/visually-hidden";
import { Text } from "@analemma/ui/typography";

import type { ImageUpload } from "@/features/images/upload/logic/image-uploads";
import {
  retryAction,
  toProgressTone,
  toStatusLabel,
} from "@/features/images/upload/logic/upload-view";
import { useTranslate } from "@/i18n/use-translate";

type Props = {
  /** 選択中の画像。 */
  upload: ImageUpload;
  /** 原稿の保存中は再送を止める。 */
  isSaving?: boolean;
  /** 失敗した画像の送信を再開する操作。 */
  retry: (id: number) => void;
  /** 送り直した後に focus を戻す操作。 */
  restore: (element: HTMLElement | null, upload: ImageUpload) => void;
  /** 画像の詳細画面の行き先。 */
  imageHref: (id: string) => string;
};

/** 選択した画像の送信状態と、その画像に対する操作。 */
export const UploadImageStatus = ({
  upload,
  isSaving = false,
  retry,
  restore,
  imageHref,
}: Props): ReactNode => {
  const t = useTranslate();
  const action = retryAction(upload);

  return (
    <div
      ref={(element) => {
        restore(element, upload);
      }}
    >
      <HStack align="center" gap={2} wrap={false}>
        {upload.imageId ? (
          <Link
            className="inline-flex items-center gap-1 text-fg is-hovered:underline"
            href={imageHref(upload.imageId)}
            shrink
            variant="none"
          >
            <Text as="span" truncate variant="label">
              {upload.file.name}
            </Text>
            <Icon name="chevron-right" size="sm" />
            <VisuallyHidden>{t("imageUpload.showImage")}</VisuallyHidden>
          </Link>
        ) : (
          <Text truncate variant="label">
            {upload.file.name}
          </Text>
        )}
        <Badge variant="soft" tone={toProgressTone(upload.status)}>
          {t(toStatusLabel(upload.status))}
        </Badge>
        {action !== "none" && (
          <Tooltip label={t("imageUpload.retry")}>
            <Button
              size="sm"
              tone="quiet"
              icon="rotate-cw"
              isDisabled={isSaving}
              pendingLabel={t("ui.pending")}
              isPending={action === "pending"}
              aria-label={t("imageUpload.retryImage", {
                name: upload.file.name,
              })}
              onPress={() => {
                retry(upload.id);
              }}
            />
          </Tooltip>
        )}
      </HStack>
    </div>
  );
};
