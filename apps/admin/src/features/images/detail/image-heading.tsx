import { memo, type ReactNode } from "react";

import { Center, HStack, VStack } from "@analemma/ui/layout";
import { Badge } from "@analemma/ui/primitives/badge";
import { Heading, Text } from "@analemma/ui/typography";

import type { ApiOutputs } from "@/api/api-types";
import { toImageStatusView } from "@/components/images/logic/image-status";
import { formatDateTime } from "@/i18n/format-date-time";
import { useLocale, useTranslate } from "@/i18n/use-translate";

/** 画像の名前の欄に渡す値。 */
type Props = Pick<
  ApiOutputs["admin"]["images"]["get"],
  "title" | "status" | "createdAt"
>;

const ImageHeadingContent = ({
  title,
  status,
  createdAt,
}: Props): ReactNode => {
  const t = useTranslate();
  const locale = useLocale();
  const isPublished = status === "published";
  const view = toImageStatusView(status);

  return (
    <VStack gap={2}>
      <Heading level={1}>{title ?? t("imageDetail.untitled")}</Heading>
      <HStack align="center" gap={2}>
        <Center as="output" inline>
          <Badge tone={isPublished ? "success" : view.tone}>
            {t(view.badge ?? "imageDetail.published")}
          </Badge>
        </Center>
        <Text as="span" tone="muted" variant="caption">
          {t("imageDetail.added", {
            date: formatDateTime(locale, createdAt),
          })}
        </Text>
      </HStack>
    </VStack>
  );
};

/** 画像の名前・状態・追加した日時。 */
export const ImageHeading = memo(ImageHeadingContent);
