import type { ReactNode, Ref } from "react";

import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";

import { useIsSubmitting } from "@/components/forms";
import { useTranslate } from "@/i18n/use-translate";

/** repeat に要素を足すボタンに渡す値。 */
type Props = {
  /** repeat の見出しの名前。 */
  label: string;
  /** 要素の数が上限に達しているか。 */
  isFull: boolean;
  /** 要素を足す関数。 */
  onAdd: () => void;
  /** ボタンの参照。 */
  ref: Ref<HTMLButtonElement>;
};

/** repeat に要素を足すボタン。 */
export const RepeatAddButton = ({
  label,
  isFull,
  onAdd,
  ref,
}: Props): ReactNode => {
  const t = useTranslate();

  return (
    <Button
      ref={ref}
      size="sm"
      tone="secondary"
      isDisabled={useIsSubmitting() || isFull}
      onPress={onAdd}
    >
      <Icon name="plus" size="md" weight="bold" />
      {t("pageModuleEditor.add", { label })}
    </Button>
  );
};
