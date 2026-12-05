import type { ReactNode } from "react";

import { Cluster } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";

import type { ImageFieldActions } from "./image-field-actions";

/** 画像を選んでいない項目に渡す値。 */
type EmptyImageFieldProps = {
  /** 項目の操作。 */
  actions: ImageFieldActions;
};

/** 画像を選んでいない項目に、画像を選ぶボタンを置く。 */
export const EmptyImageField = ({
  actions: { chooseLabel, chooseName, describedBy, trigger, onChoose },
}: EmptyImageFieldProps): ReactNode => (
  <Cluster>
    <Button
      ref={trigger}
      tone="secondary"
      size="md"
      aria-label={chooseName}
      aria-describedby={describedBy}
      onPress={onChoose}
    >
      <Icon name="image" size="sm" />
      {chooseLabel}
    </Button>
  </Cluster>
);
