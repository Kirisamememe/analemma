import type { ReactNode, Ref } from "react";

import { Button } from "@analemma/ui/primitives/button";

import { useTranslate } from "@/i18n/use-translate";

/** 削除のボタンに渡す値。 */
type Props = {
  /** 押せないか。 */
  isDisabled: boolean;
  /** 押したときに呼ぶ関数。 */
  onPress: () => void;
  /** ボタンの ref。 */
  ref?: Ref<HTMLButtonElement>;
};

/** ページモジュールを削除する、ゴミ箱のボタン。 */
export const DeleteButton = ({
  isDisabled,
  onPress,
  ref,
}: Props): ReactNode => {
  const t = useTranslate();

  return (
    <Button
      aria-label={t("pageModuleEditor.delete")}
      icon="trash-2"
      isDisabled={isDisabled}
      onPress={onPress}
      ref={ref}
      size="sm"
    />
  );
};
