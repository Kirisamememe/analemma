import type { ReactNode } from "react";

import { Cluster } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Dialog } from "@analemma/ui/primitives/overlays";
import { Text } from "@analemma/ui/typography";

import type { LeaveConfirmation } from "@/api/use-leave-confirmation";
import { useTranslate } from "@/i18n/use-translate";

/** 離れる前の確かめに渡す値。 */
type Props = {
  /** 確かめの状態。 */
  leaving: LeaveConfirmation;
};

/** 保存していない入力を残して離れる前に確かめる Dialog。 */
export const LeaveDialog = ({ leaving }: Props): ReactNode => {
  const t = useTranslate();

  const stay = (): void => {
    if (leaving._tag === "Asking") leaving.stay();
  };

  return (
    <Dialog
      isOpen={leaving._tag === "Asking"}
      onOpenChange={(open) => {
        if (!open) stay();
      }}
      title={t("pageModuleEditor.leaveTitle")}
    >
      <Text>{t("pageModuleEditor.leaveDescription")}</Text>
      <Cluster gap={2} justify="end">
        <Button onPress={stay}>{t("pageModuleEditor.stay")}</Button>
        <Button
          onPress={() => {
            if (leaving._tag === "Asking") leaving.leave();
          }}
          tone="danger"
        >
          {t("pageModuleEditor.leave")}
        </Button>
      </Cluster>
    </Dialog>
  );
};
