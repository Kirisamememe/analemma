import type { ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";
import { Notice } from "@analemma/ui/primitives/notice";
import { Text } from "@analemma/ui/typography";

import type { ImageUpload } from "@/features/images/upload/logic/image-uploads";
import { uploadNotice } from "@/features/images/upload/logic/upload-notice";
import { useTranslate } from "@/i18n/use-translate";

type Props = {
  /** 送る画像の一覧。 */
  uploads: readonly ImageUpload[];
};

/** 送った画像の全体の進み具合と、状態ごとに次にできること。 */
export const UploadNotice = ({ uploads }: Props): ReactNode => {
  const t = useTranslate();
  const notice = uploadNotice(uploads);

  if (notice === undefined) return null;

  return (
    <Notice icon={notice.icon} tone={notice.tone}>
      <VStack gap={1}>
        <Text variant="label">{t(notice.key, notice.counts)}</Text>
        {notice.details.map(({ key, count }) => (
          <Text key={key} variant="caption">
            {t(key, { count })}
          </Text>
        ))}
      </VStack>
    </Notice>
  );
};
