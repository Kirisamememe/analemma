import { type ReactNode, useId } from "react";

import { HStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Dialog } from "@analemma/ui/primitives/overlays";
import { Text } from "@analemma/ui/typography";

import { useTranslate } from "@/i18n/use-translate";

/** `ConfirmDialog` に渡す値。 */
type Props = {
  /** 開いているか。 */
  isOpen: boolean;
  /** 確認する内容を伝える見出し。 */
  title: string;
  /** 確定すると何が起きるかの説明。 */
  description?: string | undefined;
  /** 確定のボタンの文言。 */
  confirmLabel: string;
  /** 確定のボタンの見た目の用途(既定は danger)。 */
  confirmTone?: "danger" | "primary" | "secondary" | undefined;
  /** やめるボタンの文言(既定はキャンセル)。 */
  cancelLabel?: string | undefined;
  /** 確定した操作を送信中か。 */
  isPending?: boolean | undefined;
  /** 確定のボタンを押せないか。 */
  isConfirmDisabled?: boolean | undefined;
  /** 確定のボタンを押したときに呼ぶ関数。 */
  onConfirm: () => void;
  /** やめるボタンを押したときと、Escape などで閉じたときに呼ぶ関数。 */
  onCancel: () => void;
};

/** 取り消せない操作の前や、画面を離れる前に、説明を見せて確認する Dialog。 */
export const ConfirmDialog = ({
  isOpen,
  title,
  description,
  confirmLabel,
  confirmTone = "danger",
  cancelLabel,
  isPending = false,
  isConfirmDisabled = false,
  onConfirm,
  onCancel,
}: Props): ReactNode => {
  const t = useTranslate();
  const descriptionId = useId();

  return (
    <Dialog
      {...(description === undefined ? {} : { descriptionId })}
      isOpen={isOpen}
      isPending={isPending}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
      title={title}
    >
      {description !== undefined && (
        <Text id={descriptionId}>{description}</Text>
      )}
      <HStack gap={2} justify="end">
        <Button isDisabled={isPending} onPress={onCancel}>
          {cancelLabel ?? t("ui.cancel")}
        </Button>
        <Button
          isDisabled={isConfirmDisabled}
          isPending={isPending}
          onPress={onConfirm}
          pendingLabel={t("ui.pending")}
          tone={confirmTone}
        >
          {confirmLabel}
        </Button>
      </HStack>
    </Dialog>
  );
};
