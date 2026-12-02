import { type ReactNode, useContext } from "react";

import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";

import { TagPinContext } from "@/features/tags/hooks/tag-pin-context";
import { useTranslate } from "@/i18n/use-translate";

type TagPinButtonProps = {
  /** タグの ID。 */
  id: string;
  /** タグの名前。 */
  name: string;
  /** 固定タグか。 */
  pinned: boolean;
  /** 普通のタグを固定する操作。 */
  onPin: (id: string, name: string) => void;
  /** 固定タグの固定を外す操作。 */
  onUnpin: (id: string, name: string) => void;
  /** 固定・解除ボタンの要素が mount・unmount されたときに呼ぶ関数。 */
  onPinButtonRef?:
    | ((id: string, element: HTMLButtonElement | null) => void)
    | undefined;
};

/** タグの固定・解除を行うボタン。 */
export const TagPinButton = ({
  id,
  name,
  pinned,
  onPin,
  onUnpin,
  onPinButtonRef,
}: TagPinButtonProps): ReactNode => {
  const t = useTranslate();
  const { isUpdating, pendingTagId } = useContext(TagPinContext);
  const isPinPending = pendingTagId === id;
  const isDisabled = isUpdating && !isPinPending;
  const pinIcon = pinned ? "pin-off" : "pin";
  const pinText = pinned ? t("tagManager.unpin") : t("tagManager.pin");

  const pendingLabel = pinned
    ? t("tagManager.pinning")
    : t("tagManager.unpinning");

  const pinLabel = pinned
    ? t("tagManager.unpinTag", { name })
    : t("tagManager.pinTag", { name });

  const pinButtonRef =
    onPinButtonRef === undefined
      ? undefined
      : (element: HTMLButtonElement | null): void => {
          onPinButtonRef(id, element);
        };

  const togglePin = (): void => {
    if (pinned) onUnpin(id, name);
    else onPin(id, name);
  };

  return (
    <Button
      size="sm"
      aria-label={pinLabel}
      isDisabled={isDisabled}
      isPending={isPinPending}
      pendingLabel={pendingLabel}
      ref={pinButtonRef}
      onPress={togglePin}
    >
      <Icon name={pinIcon} size="sm" />
      {pinText}
    </Button>
  );
};
