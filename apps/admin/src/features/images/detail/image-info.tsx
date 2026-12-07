import { memo, type ReactNode } from "react";

import { Center, HStack, VStack } from "@analemma/ui/layout";
import { Badge } from "@analemma/ui/primitives/badge";
import { Heading, Text } from "@analemma/ui/typography";

import { toShotInfo } from "./logic/shot-info";

import type { ApiOutputs } from "@/api/api-types";
import { toImageStatusView } from "@/components/images/logic/image-status";
import { ColumnInfoList } from "@/features/images/ui/info/column-info-list";
import { StackedInfoList } from "@/features/images/ui/info/stacked-info-list";
import { formatDateTime } from "@/i18n/format-date-time";
import { useLocale, useTranslate } from "@/i18n/use-translate";

/** 画像の情報の欄に渡す値。 */
type Props = Pick<
  ApiOutputs["admin"]["images"]["get"],
  "title" | "description" | "alt" | "status" | "createdAt"
> &
  Parameters<typeof toShotInfo>[0] & {
    /** 前後の画像の取得に失敗したときの案内。 */
    navigationError?: ReactNode;
  };

const ImageInfoContent = ({ navigationError, ...image }: Props): ReactNode => {
  const t = useTranslate();
  const locale = useLocale();
  const name = image.title ?? t("imageDetail.untitled");
  const isPublished = image.status === "published";
  const status = toImageStatusView(image.status);
  const shot = toShotInfo(image, { locale, t });

  const texts = [
    { label: t("imageDetail.description"), value: image.description },
    { label: t("imageDetail.alt"), value: image.alt },
  ].flatMap(({ label, value }) => (value === null ? [] : [{ label, value }]));

  return (
    <>
      <VStack gap={2}>
        <Heading level={1}>{name}</Heading>
        <HStack align="center" gap={2}>
          <Center as="output" inline>
            <Badge tone={isPublished ? "success" : status.tone}>
              {t(status.badge ?? "imageDetail.published")}
            </Badge>
          </Center>
          <Text as="span" tone="muted" variant="caption">
            {t("imageDetail.added", {
              date: formatDateTime(locale, image.createdAt),
            })}
          </Text>
        </HStack>
      </VStack>
      {navigationError}
      {texts.length > 0 && <StackedInfoList items={texts} />}
      <VStack gap={3}>
        <Heading level={2}>{t("imageDetail.shotHeading")}</Heading>
        {shot.length === 0 ? (
          <Text tone="muted">{t("imageDetail.noShotInfo")}</Text>
        ) : (
          <ColumnInfoList
            items={shot.map(({ label, value }) => ({
              label: t(label),
              value,
            }))}
          />
        )}
      </VStack>
    </>
  );
};

/** 画像の名前・状態・説明・撮影の情報。 */
export const ImageInfo = memo(ImageInfoContent);
