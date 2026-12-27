import { memo, type ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";
import { Heading, Text } from "@analemma/ui/typography";

import { toShotInfo } from "./logic/shot-info";

import type { ApiOutputs } from "@/api/api-types";
import { ColumnInfoList } from "@/features/images/ui/info/column-info-list";
import { StackedInfoList } from "@/features/images/ui/info/stacked-info-list";
import { useLocale, useTranslate } from "@/i18n/use-translate";

/** 画像の情報の欄に渡す値。 */
type Props = Pick<ApiOutputs["admin"]["images"]["get"], "description" | "alt"> &
  Parameters<typeof toShotInfo>[0];

const ImageInfoContent = (image: Props): ReactNode => {
  const t = useTranslate();
  const locale = useLocale();
  const shot = toShotInfo(image, { locale, t });

  const texts = [
    { label: t("imageDetail.description"), value: image.description },
    { label: t("imageDetail.alt"), value: image.alt },
  ].flatMap(({ label, value }) => (value === null ? [] : [{ label, value }]));

  return (
    <>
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

/** 画像の説明と撮影の情報。 */
export const ImageInfo = memo(ImageInfoContent);
