import { type ReactNode, useContext } from "react";

import { Button } from "@analemma/ui/primitives/button";

import { SavePendingContext } from "../hooks/save-pending-context";

import { useTranslate } from "@/i18n/use-translate";

/** 保存中かだけを購読する保存のボタン。 */
export const SaveButton = (): ReactNode => {
  const t = useTranslate();
  const isPending = useContext(SavePendingContext);

  return (
    <Button
      pendingLabel={t("ui.pending")}
      isPending={isPending}
      type="submit"
      tone="primary"
    >
      {t("pageModuleEditor.save")}
    </Button>
  );
};
