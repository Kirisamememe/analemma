import { type ReactNode, useContext } from "react";

import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";

import { TagPinContext } from "@/features/tags/hooks/tag-pin-context";
import { useTranslate } from "@/i18n/use-translate";

type Props = {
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
};

/** タグの固定・解除を行うボタン。 */
export const TagPinButton = ({
  id,
  name,
  pinned,
  onPin,
  onUnpin,
}: Props): ReactNode => {
  const t = useTranslate();
  const { isUpdating, pending } = useContext(TagPinContext);

  const isPinPending =
    pending !== undefined && pending.kind !== "reorder" && pending.id === id;

  const isDisabled = isUpdating && !isPinPending;
  const pinIcon = pinned ? "pin-off" : "pin";
  const pinText = pinned ? t("tagManager.unpin") : t("tagManager.pin");

  const pendingLabel =
    pending?.kind === "unpin"
      ? t("tagManager.unpinning")
      : t("tagManager.pinning");

  const pinLabel = pinned
    ? t("tagManager.unpinTag", { name })
    : t("tagManager.pinTag", { name });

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
      onPress={togglePin}
    >
      <Icon name={pinIcon} size="sm" />
      {pinText}
    </Button>
  );
};
