import { type ReactNode, useId } from "react";

import { PHOTO_MAX_BYTES } from "@analemma/contract";
import { VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { FileTrigger } from "@analemma/ui/primitives/file-trigger";
import { Icon } from "@analemma/ui/primitives/graphics";
import { Text } from "@analemma/ui/typography";

import { formatFileSize } from "@/features/images/upload/logic/upload-view";
import { useLocale, useTranslate } from "@/i18n/use-translate";

const ACCEPTED_TYPES = [
  "image/jpeg",
  "image/heic",
  "image/heif",
  "image/png",
  "image/webp",
  "image/avif",
  ".heic",
  ".heif",
] as const;

type Props = {
  /** 選んだ画像を受け取る関数。 */
  onFiles: (files: readonly File[]) => void;
  /** 画像を選べない状態か。 */
  isDisabled?: boolean;
};

/** 画像を選ぶボタンと、選べる形式・大きさの説明。 */
export const UploadFileInput = ({
  onFiles,
  isDisabled = false,
}: Props): ReactNode => {
  const t = useTranslate();
  const locale = useLocale();
  const hintId = useId();

  return (
    <FileTrigger
      acceptedFileTypes={ACCEPTED_TYPES}
      allowsMultiple
      onSelect={onFiles}
    >
      <Button
        aria-label={t("imageUpload.choose")}
        aria-describedby={hintId}
        size="card"
        tone="dashed"
        isDisabled={isDisabled}
      >
        <Icon name="plus" />
        <VStack as="span" gap={1}>
          <Text as="span" variant="label">
            {t("imageUpload.choose")}
          </Text>
          <Text as="span" tone="muted" variant="caption" id={hintId}>
            {t("imageUpload.guide.file", {
              limit: formatFileSize(locale, PHOTO_MAX_BYTES),
            })}
          </Text>
        </VStack>
      </Button>
    </FileTrigger>
  );
};
