import type { ReactNode } from "react";

import type { LeaveConfirmation } from "@/api/use-leave-confirmation";
import { ConfirmDialog } from "@/components/confirm-dialog/ui/confirm-dialog";
import { useTranslate } from "@/i18n/use-translate";

type Props = {
  /** 確かめの状態と、残る・続ける操作。 */
  leaving: LeaveConfirmation;
  /** 「完了」で破棄する、追加できなかった画像の枚数。 */
  discarded?: number | undefined;
};

const LEAVE = {
  title: "imageUpload.leaveTitle",
  stay: "imageUpload.stay",
  leave: "imageUpload.leave",
} as const;

const DISCARD = {
  title: "imageUpload.discardTitle",
  stay: "imageUpload.keep",
  leave: "imageUpload.discard",
} as const;

/** 未送信の画像や入力を残して画面を離れる前と、追加できなかった画像を残して完了する前に確かめる。 */
export const UploadLeaveDialog = ({ leaving, discarded }: Props): ReactNode => {
  const t = useTranslate();
  const keys = discarded === undefined ? LEAVE : DISCARD;

  return (
    <ConfirmDialog
      cancelLabel={t(keys.stay)}
      confirmLabel={t(keys.leave)}
      description={
        discarded === undefined
          ? t("imageUpload.leaveDescription")
          : t("imageUpload.discardDescription", { count: discarded })
      }
      isOpen={leaving._tag === "Asking"}
      onCancel={leaving.stay}
      onConfirm={leaving.leave}
      title={t(keys.title)}
    />
  );
};
