import type { ReactNode } from "react";

import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";

import type { ImageFieldActions } from "./image-field-actions";

/** 画像を選んでいないフィールドに渡す値。 */
type Props = {
  /** フィールドの操作。 */
  actions: ImageFieldActions;
};

/** 画像を選んでいないフィールドに、画像を選ぶボタンを置く。 */
export const EmptyImageField = ({
  actions: { chooseLabel, chooseName, isDisabled, describedBy, onChoose },
}: Props): ReactNode => (
  <Button
    className="self-start"
    tone="secondary"
    size="md"
    aria-label={chooseName}
    aria-describedby={describedBy}
    isDisabled={isDisabled}
    onPress={onChoose}
  >
    <Icon name="image" size="sm" />
    {chooseLabel}
  </Button>
);
