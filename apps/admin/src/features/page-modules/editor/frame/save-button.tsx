import type { ReactNode } from "react";

import { Button } from "@analemma/ui/primitives/button";

import { useIsSubmitting } from "@/components/forms";
import { useTranslate } from "@/i18n/use-translate";

/** 保存のボタンに渡す値。 */
type Props = {
  /** 送るフォームの ID(ボタンはフォームの外の帯に出る)。 */
  form: string;
};

/** 保存中かだけを購読する保存のボタン。 */
export const SaveButton = ({ form }: Props): ReactNode => {
  const t = useTranslate();

  return (
    <Button
      form={form}
      pendingLabel={t("ui.pending")}
      isPending={useIsSubmitting()}
      size="sm"
      type="submit"
      tone="primary"
    >
      {t("pageModuleEditor.save")}
    </Button>
  );
};
