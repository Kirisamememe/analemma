import { useToast } from "@analemma/ui/primitives/overlays";

import { useAppContext, useGoToLogin } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { toastId } from "@/components/logic/toast-id";
import { sendLogOut } from "@/features/session/queries/log-out";
import { useTranslate } from "@/i18n/use-translate";

const FAILURE_TOAST_ID = toastId("log-out");

/** 今のセッションからログアウトする操作。 */
export const useLogOut = () => {
  const t = useTranslate();
  const toast = useToast();
  const goToLogin = useGoToLogin();
  const { clear } = useApiCache();
  const { api } = useAppContext();

  const logOut = useApiMutation({
    send: () => sendLogOut(api),
    onSuccess: () => {
      clear();
      goToLogin();
    },
    onError: () => {
      toast.show({
        id: FAILURE_TOAST_ID,
        tone: "danger",
        message: t("session.logOutFailed"),
      });
    },
  });

  return {
    isPending: logOut.isPending,
    mutate: (): void => {
      toast.close(FAILURE_TOAST_ID);
      logOut.mutate();
    },
  };
};
