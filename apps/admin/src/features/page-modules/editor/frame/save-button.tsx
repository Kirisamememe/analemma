import { type ReactNode, useSyncExternalStore } from "react";

import { Button } from "@analemma/ui/primitives/button";

import type { ChangeTracker } from "../hooks/use-change-tracker";

import { useIsSubmitting } from "@/components/forms";
import { useTranslate } from "@/i18n/use-translate";

/** 保存のボタンに渡す値。 */
type Props = {
  /** 保存した値との違いを答える store。 */
  changes: ChangeTracker;
  /** 送るフォームの ID(ボタンはフォームの外の帯に出る)。 */
  form: string;
};

/** 変更が無い間は押せない保存のボタン。 */
export const SaveButton = ({ changes, form }: Props): ReactNode => {
  const t = useTranslate();

  const hasChanges = useSyncExternalStore(
    changes.subscribe,
    changes.hasChanges,
  );

  return (
    <Button
      form={form}
      pendingLabel={t("ui.pending")}
      isDisabled={!hasChanges}
      isPending={useIsSubmitting()}
      size="sm"
      type="submit"
      tone="primary"
    >
      {t("pageModuleEditor.save")}
    </Button>
  );
};
