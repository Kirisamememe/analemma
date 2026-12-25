import { type ReactNode, useSyncExternalStore } from "react";

import { Button } from "@analemma/ui/primitives/button";
import { ModalActions } from "@analemma/ui/primitives/overlays";

import type { useImageSelection } from "../hooks/use-image-selection";

import { useTranslate } from "@/i18n/use-translate";

type Selection = ReturnType<typeof useImageSelection>;

/** 選択の取り消しと確定の操作に渡す値。 */
type Props = Pick<Selection, "confirm" | "count"> &
  Pick<Selection["source"], "subscribe"> & {
    /** 選択を取り消す。 */
    onClose: () => void;
    /** 選んだ画像を送っているか。 */
    pending: boolean;
  };

/** 選択の取り消しと確定の操作。 */
export const SelectionActions = ({
  subscribe,
  confirm,
  count,
  onClose,
  pending,
}: Props): ReactNode => {
  const t = useTranslate();
  const selected = useSyncExternalStore(subscribe, count);

  return (
    <ModalActions>
      <Button tone="quiet" isDisabled={pending} onPress={onClose}>
        {t("ui.cancel")}
      </Button>
      <Button
        pendingLabel={t("ui.pending")}
        isPending={pending}
        tone="primary"
        isDisabled={selected === 0}
        onPress={confirm}
      >
        {t("imagePicker.confirm")}
      </Button>
    </ModalActions>
  );
};
