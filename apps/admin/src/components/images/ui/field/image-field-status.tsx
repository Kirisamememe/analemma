import type { ReactNode } from "react";

import { HStack, VStack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";

import type { ImageFieldActions } from "./image-field-actions";

/** 画像を出せない項目に渡す値。 */
type Props = {
  /** 項目の操作。 */
  actions: ImageFieldActions;
  /** 読み込み中・読み込めなかった・見つからない・配信用の画像が無い、の知らせ。 */
  children: ReactNode;
};

/** 画像の代わりに、項目の状態と、差し替える・外す操作を沈んだ面に並べる。 */
export const ImageFieldStatus = ({
  actions: {
    chooseLabel,
    chooseName,
    removeLabel,
    removeName,
    canRemove,
    isDisabled,
    describedBy,
    trigger,
    onChoose,
    onRemove,
  },
  children,
}: Props): ReactNode => (
  <VStack
    align="center"
    className={merge(
      "w-full text-center",
      "rounded-control bg-surface-sunken px-4 py-6 edge-outer @sm:max-w-80",
    )}
    gap={4}
  >
    {children}
    <HStack className="justify-center" gap={2}>
      <Button
        ref={trigger}
        tone="secondary"
        size="sm"
        aria-label={chooseName}
        aria-describedby={describedBy}
        isDisabled={isDisabled}
        onPress={onChoose}
      >
        <Icon name="arrow-left-right" size="sm" />
        {chooseLabel}
      </Button>
      {canRemove && (
        <Button
          tone="secondary"
          size="sm"
          aria-label={removeName}
          isDisabled={isDisabled}
          onPress={onRemove}
        >
          <Icon name="x" size="sm" />
          {removeLabel}
        </Button>
      )}
    </HStack>
  </VStack>
);
