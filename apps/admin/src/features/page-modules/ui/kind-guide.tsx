import type { ReactNode } from "react";

import { Cluster, VStack } from "@analemma/ui/layout";
import { Icon } from "@analemma/ui/primitives/graphics";
import { Heading, Text } from "@analemma/ui/typography";

import { KindExample } from "./kind-example";

import { useTranslate } from "@/i18n/use-translate";

/** ページモジュールの種類を公開サイトから追加する方法。 */
export const KindGuide = (): ReactNode => {
  const t = useTranslate();

  return (
    <aside
      aria-label={t("pageModuleEditor.addKindTitle")}
      className="rounded-surface bg-info/10 p-4"
    >
      <VStack gap={2}>
        <Cluster align="start" gap={2} wrap={false}>
          <Cluster
            as="span"
            className="h-6 shrink-0 text-info"
            gap={0}
            inline
            wrap={false}
          >
            <Icon name="info" />
          </Cluster>
          <Heading level={2}>{t("pageModuleEditor.addKindTitle")}</Heading>
        </Cluster>
        <Text>{t("pageModuleEditor.addKindSummary")}</Text>
        <KindExample />
      </VStack>
    </aside>
  );
};
