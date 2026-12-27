import { type ReactNode, useState } from "react";

import { VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { useToast } from "@analemma/ui/primitives/overlays";
import { Heading, Text } from "@analemma/ui/typography";

import { useAppContext, useGoToLogin } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { ConfirmDialog } from "@/components/confirm-dialog/ui/confirm-dialog";
import { sendLogOutAll } from "@/features/session/queries/log-out";
import { useTranslate } from "@/i18n/use-translate";

const FAILURE_TOAST_ID = "log-out-all";

/** すべてのセッションからログアウトする操作。 */
export const LogOutAllSection = (): ReactNode => {
  const t = useTranslate();
  const goToLogin = useGoToLogin();
  const { clear } = useApiCache();
  const { api } = useAppContext();
  const [isConfirming, setConfirming] = useState(false);
  const toast = useToast();

  const logOutAll = useApiMutation({
    send: () => sendLogOutAll(api),
    onSuccess: () => {
      clear();
      goToLogin();
    },
    onError: () => {
      toast.show({
        id: FAILURE_TOAST_ID,
        tone: "danger",
        message: t("sessions.logOutAllFailed"),
      });
    },
  });

  const cancel = (): void => {
    toast.close(FAILURE_TOAST_ID);
    setConfirming(false);
  };

  return (
    <VStack align="start" as="section" gap={4}>
      <Heading level={2}>{t("sessions.title")}</Heading>
      <Text tone="muted">{t("sessions.description")}</Text>
      <Button
        onPress={() => {
          setConfirming(true);
        }}
        tone="danger"
      >
        {t("sessions.logOutAll")}
      </Button>
      <ConfirmDialog
        confirmLabel={t("sessions.logOutAll")}
        description={t("sessions.description")}
        isOpen={isConfirming}
        isPending={logOutAll.isPending}
        onCancel={cancel}
        onConfirm={() => {
          toast.close(FAILURE_TOAST_ID);
          logOutAll.mutate();
        }}
        title={t("sessions.logOutAllTitle")}
      />
    </VStack>
  );
};
