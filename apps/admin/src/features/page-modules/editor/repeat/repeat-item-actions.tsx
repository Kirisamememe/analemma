import type { ReactNode } from "react";

import { Button } from "@analemma/ui/primitives/button";

import type { RepeatFocus } from "../logic/repeat-items";

import { useIsSubmitting } from "@/components/forms";
import { useTranslate } from "@/i18n/use-translate";

/** repeat の要素の操作に渡す値。 */
export type RepeatItemActionsProps = {
  /** 要素の ID。 */
  id: string;
  /** repeat の見出しの名前。 */
  label: string;
  /** 何番目の要素か(1から)。 */
  position: number;
  /** 最後の要素か。 */
  isLast: boolean;
  /** 要素を上か下へ動かす関数。 */
  onMove: (id: string, direction: -1 | 1) => void;
  /** 要素を外す関数。 */
  onRemove: (id: string) => void;
  /** focus を移すボタンを覚える関数。 */
  remember: (focus: RepeatFocus) => (button: HTMLButtonElement | null) => void;
};

/** repeat の要素を動かす・外すボタン。 */
export const RepeatItemActions = ({
  id,
  label,
  position,
  isLast,
  onMove,
  onRemove,
  remember,
}: RepeatItemActionsProps): ReactNode => {
  const t = useTranslate();
  const isSubmitting = useIsSubmitting();
  const name = { label, position };

  return (
    <>
      <Button
        aria-label={t("pageModuleEditor.up", name)}
        icon="arrow-up"
        iconWeight="bold"
        rounded="xs"
        ref={remember({ id, button: "up" })}
        size="sm"
        tone="quiet"
        isDisabled={isSubmitting || position === 1}
        onPress={() => {
          onMove(id, -1);
        }}
      />
      <Button
        aria-label={t("pageModuleEditor.down", name)}
        icon="arrow-down"
        iconWeight="bold"
        rounded="xs"
        ref={remember({ id, button: "down" })}
        size="sm"
        tone="quiet"
        isDisabled={isSubmitting || isLast}
        onPress={() => {
          onMove(id, 1);
        }}
      />
      <Button
        aria-label={t("pageModuleEditor.remove", name)}
        icon="trash-2"
        iconWeight="bold"
        rounded="xs"
        ref={remember({ id, button: "remove" })}
        size="sm"
        tone="quiet"
        isDisabled={isSubmitting}
        onPress={() => {
          onRemove(id);
        }}
      />
    </>
  );
};
