import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";
import { Badge } from "@analemma/ui/primitives/badge";
import { Button } from "@analemma/ui/primitives/button";

import { useTranslate } from "@/i18n/use-translate";

/** 公開状態の欄に渡す値。 */
type Props = {
  /** 公開しているか。 */
  published: boolean;
  /** 切り替えられないか。 */
  isDisabled: boolean;
  /** 切り替えを送っているか。 */
  isPending?: boolean;
  /** 公開と非公開を切り替える関数。 */
  onToggle?: () => void;
  /** 切り替えの左に置く操作。 */
  children?: ReactNode;
};

/** 今の公開状態と、公開と非公開を切り替えるボタン。 */
export const PublicationControl = ({
  published,
  isDisabled,
  isPending = false,
  onToggle,
  children,
}: Props): ReactNode => {
  const t = useTranslate();

  return (
    <HStack justify="between" wrap={false}>
      <Badge tone={published ? "success" : "neutral"}>
        {t(published ? "pageModules.published" : "pageModules.unpublished")}
      </Badge>
      <HStack gap={2} wrap={false}>
        {children}
        <Button
          icon={published ? "eye-off" : "globe"}
          isDisabled={isDisabled}
          isPending={isPending}
          onPress={onToggle}
          pendingLabel={t("ui.pending")}
          size="sm"
        >
          {t(published ? "pageModules.unpublish" : "pageModules.publish")}
        </Button>
      </HStack>
    </HStack>
  );
};
