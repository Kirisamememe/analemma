import { type ReactNode, useSyncExternalStore } from "react";

import { Button } from "@analemma/ui/primitives/button";

import type { SaveReview } from "../changes/hooks/use-save-review";
import type { ChangeTracker } from "../hooks/use-change-tracker";

import { useIsSubmitting } from "@/components/forms";
import { useTranslate } from "@/i18n/use-translate";

/** 保存のボタンに渡す値。 */
type Props = {
  /** 保存した値との違いを答える store。 */
  changes: ChangeTracker;
  /** 保存の前に変更を見せる store。 */
  review: SaveReview;
  /** 送るフォームの ID(ボタンはフォームの外の、上部のバーに出る)。 */
  form: string;
};

/** 変更が無い間は押せない保存のボタン。 */
export const SaveButton = ({ changes, review, form }: Props): ReactNode => {
  const t = useTranslate();

  const hasChanges = useSyncExternalStore(
    changes.subscribe,
    changes.hasChanges,
  );

  const isAsking = useSyncExternalStore(review.subscribe, review.isAsking);
  const isSubmitting = useIsSubmitting();

  return (
    <Button
      form={form}
      pendingLabel={t("ui.pending")}
      isDisabled={!hasChanges}
      isPending={isSubmitting && !isAsking}
      size="sm"
      type="submit"
      tone="primary"
    >
      {t("pageModuleEditor.save")}
    </Button>
  );
};
