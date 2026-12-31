import type { ReactNode } from "react";

import type { LeaveConfirmation } from "@/api/use-leave-confirmation";
import { ConfirmDialog } from "@/components/confirm-dialog/ui/confirm-dialog";
import { useTranslate } from "@/i18n/use-translate";

/** 離れる前の確認の Dialog に渡す値。 */
type Props = {
  /** 確認の状態。 */
  leaving: LeaveConfirmation;
};

/** 保存していない入力を残して離れる前に確かめる Dialog。 */
export const LeaveDialog = ({ leaving }: Props): ReactNode => {
  const t = useTranslate();

  return (
    <ConfirmDialog
      cancelLabel={t("pageModuleEditor.stay")}
      confirmLabel={t("pageModuleEditor.leave")}
      description={t("pageModuleEditor.leaveDescription")}
      isOpen={leaving._tag === "Asking"}
      onCancel={() => {
        if (leaving._tag === "Asking") leaving.stay();
      }}
      onConfirm={() => {
        if (leaving._tag === "Asking") leaving.leave();
      }}
      title={t("pageModuleEditor.leaveTitle")}
    />
  );
};
