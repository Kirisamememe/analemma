import type { ReactNode } from "react";

import { Button } from "@analemma/ui/primitives/button";

import { useIsSubmitting } from "@/components/forms";
import { useTranslate } from "@/i18n/use-translate";

/** 保存中かだけを購読する保存のボタン。 */
export const SaveButton = (): ReactNode => {
  const t = useTranslate();

  return (
    <Button
      pendingLabel={t("ui.pending")}
      isPending={useIsSubmitting()}
      type="submit"
      tone="primary"
    >
      {t("pageModuleEditor.save")}
    </Button>
  );
};
