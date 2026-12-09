import { type ReactNode, useState } from "react";

import { HStack, VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Dialog, useToast } from "@analemma/ui/primitives/overlays";
import { Heading, Text } from "@analemma/ui/typography";

import { useAppContext, useGoToLogin } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { toastId } from "@/components/logic/toast-id";
import { sendLogOutAll } from "@/features/session/queries/log-out";
import { useTranslate } from "@/i18n/use-translate";

const FAILURE_TOAST_ID = toastId("log-out-all");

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

  const changeOpen = (open: boolean): void => {
    if (!open) toast.close(FAILURE_TOAST_ID);

    setConfirming(open);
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
      <Dialog
        isOpen={isConfirming}
        isPending={logOutAll.isPending}
        onOpenChange={changeOpen}
        title={t("sessions.logOutAllTitle")}
      >
        <Text>{t("sessions.description")}</Text>
        <HStack gap={2} justify="end">
          <Button
            isDisabled={logOutAll.isPending}
            onPress={() => {
              toast.close(FAILURE_TOAST_ID);
              setConfirming(false);
            }}
          >
            {t("passkeys.cancel")}
          </Button>
          <Button
            pendingLabel={t("ui.pending")}
            isPending={logOutAll.isPending}
            onPress={() => {
              toast.close(FAILURE_TOAST_ID);
              logOutAll.mutate();
            }}
            tone="danger"
          >
            {t("sessions.logOutAll")}
          </Button>
        </HStack>
      </Dialog>
    </VStack>
  );
};
