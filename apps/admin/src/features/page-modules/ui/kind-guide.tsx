import type { ReactNode } from "react";

import { Heading, Stack, Text } from "@analemma/ui/layout";
import { Icon } from "@analemma/ui/primitives/graphics";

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
      <Stack gap={2}>
        <div className="flex items-start gap-2">
          <span className="inline-flex h-6 shrink-0 items-center text-info">
            <Icon name="info" />
          </span>
          <Heading level={2}>{t("pageModuleEditor.addKindTitle")}</Heading>
        </div>
        <Text>{t("pageModuleEditor.addKindSummary")}</Text>
        <KindExample />
      </Stack>
    </aside>
  );
};
