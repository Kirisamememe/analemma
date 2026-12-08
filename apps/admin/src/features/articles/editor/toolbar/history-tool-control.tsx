import type { ReactNode } from "react";

import type { IconName } from "@analemma/ui/primitives/graphics";

import type { ValueStore } from "@/features/articles/editor/create-body-mount";
import { useValueStore } from "@/features/articles/editor/hooks/use-value-store";
import { FormatToolButton } from "@/features/articles/ui/editor/toolbar/format-tool-button";

/** 取り消しとやり直しのボタンに渡す値。 */
type Props = {
  /** 押せるか。 */
  store: ValueStore<boolean>;
  /** ボタンのアイコン。 */
  icon: IconName;
  /** 操作の名前。 */
  label: string;
  /** 押したときに行う操作。 */
  onPress: () => void;
};

/** 取り消しかやり直しのボタンを、押せるかを読んで出す。 */
export const HistoryToolControl = ({
  store,
  icon,
  label,
  onPress,
}: Props): ReactNode => {
  const isEnabled = useValueStore(store);

  return (
    <FormatToolButton
      icon={icon}
      isDisabled={!isEnabled}
      label={label}
      onPress={onPress}
    />
  );
};
