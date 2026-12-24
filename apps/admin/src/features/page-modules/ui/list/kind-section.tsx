import { type ReactNode, useId } from "react";

import { HStack, VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Heading, Text } from "@analemma/ui/typography";

import { PageModuleGrid } from "./page-module-grid";

import { useTranslate } from "@/i18n/use-translate";

type Props = {
  /** 種類のラベル。 */
  kindLabel: string;
  /** その種類のページモジュールを作る画面を開く関数。 */
  onAdd: () => void;
  /** その種類のページモジュールのカード。 */
  children: ReactNode;
};

/** 同じ種類のページモジュールを、種類の見出しの下に並べる。 */
export const KindSection = ({
  kindLabel,
  onAdd,
  children,
}: Props): ReactNode => {
  const t = useTranslate();
  const id = useId();

  return (
    <VStack aria-labelledby={id} as="section" gap={2}>
      <HStack gap={4} justify="between" wrap={false}>
        <Heading id={id} level={2}>
          {kindLabel}
        </Heading>
        <Button
          aria-label={t("pageModules.addToKind", { kind: kindLabel })}
          className="-me-3 shrink-0 text-fg-muted"
          icon="plus"
          size="sm"
          tone="quiet"
          onPress={onAdd}
        >
          <Text as="span" variant="caption">
            {t("pageModules.add")}
          </Text>
        </Button>
      </HStack>
      <PageModuleGrid>{children}</PageModuleGrid>
    </VStack>
  );
};
