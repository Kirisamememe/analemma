import type { ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";
import { Text } from "@analemma/ui/typography";

import { useTranslate } from "@/i18n/use-translate";

const PUSH_KINDS_COMMAND = "analemma push-kinds ./src/lib/kinds.ts";

/** 種類を足す手順を、開いて読む欄。 */
export const KindExample = (): ReactNode => {
  const t = useTranslate();

  return (
    <details>
      <summary className="w-fit cursor-pointer rounded-control text-info outline-hidden focus-visible:focus-ring">
        <Text as="span" variant="label">
          {t("pageModuleEditor.addKindExample")}
        </Text>
      </summary>
      <div className="pt-2">
        <VStack gap={2}>
          <Text tone="muted">{t("pageModuleEditor.defineKind")}</Text>
          <Text tone="muted">{t("pageModuleEditor.deployKind")}</Text>
          <Text>
            <code>{PUSH_KINDS_COMMAND}</code>
          </Text>
          <Text tone="muted">{t("pageModuleEditor.refreshAfterDeploy")}</Text>
        </VStack>
      </div>
    </details>
  );
};
