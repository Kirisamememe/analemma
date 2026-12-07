import { type ReactNode, useId } from "react";

import { Cluster } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Dialog } from "@analemma/ui/primitives/overlays";
import { Text } from "@analemma/ui/typography";

import { useTranslate } from "@/i18n/use-translate";

type Props = {
  /** 固定を外せないタグの名前。 */
  name: string;
  /** Dialog を開いているか。 */
  isOpen: boolean;
  /** Dialog を閉じる関数。 */
  onClose: () => void;
};

/** 固定を外せないことを伝える Dialog。 */
export const UnpinBlockedDialog = ({
  name,
  isOpen,
  onClose,
}: Props): ReactNode => {
  const t = useTranslate();
  const descriptionId = useId(); // TODO: コレクション条件の実装後に TagManager から開く

  return (
    <Dialog
      descriptionId={descriptionId}
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={t("tagManager.unpinBlockedTitle", { name })}
    >
      <Text>
        <span id={descriptionId}>
          {t("tagManager.unpinBlockedDescription")}
        </span>
      </Text>
      <Cluster gap={2} justify="end">
        <Button tone="primary" onPress={onClose}>
          {t("tagManager.unpinBlockedClose")}
        </Button>
      </Cluster>
    </Dialog>
  );
};
