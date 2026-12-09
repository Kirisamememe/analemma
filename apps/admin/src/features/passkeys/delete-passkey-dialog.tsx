import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Dialog, useToast } from "@analemma/ui/primitives/overlays";
import { Text } from "@analemma/ui/typography";

import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { toastId } from "@/components/logic/toast-id";
import { toDeleteFailure } from "@/features/passkeys/logic/to-passkey-notice";
import type { PasskeySummary } from "@/features/passkeys/passkey-row";
import { deletePasskey } from "@/features/passkeys/queries/delete-passkey";
import { PASSKEYS_QUERY_KEY } from "@/features/passkeys/queries/passkeys-query";
import { useTranslate } from "@/i18n/use-translate";

/** パスキーを削除する Dialog に渡す値。 */
type Props = {
  /** 開いているか。 */
  isOpen: boolean;
  /** 削除するパスキー。 */
  passkey: PasskeySummary;
  /** 閉じる関数。 */
  onClose: () => void;
};

const FAILURE_TOAST_ID = toastId("delete-passkey");

/** 再認証をしてから、パスキーを削除する Dialog。 */
export const DeletePasskeyDialog = ({
  isOpen,
  passkey,
  onClose,
}: Props): ReactNode => {
  const t = useTranslate();
  const toast = useToast();

  const close = (): void => {
    toast.close(FAILURE_TOAST_ID);
    onClose();
  };

  const { refresh } = useApiCache();
  const { api, authenticator } = useAppContext();

  const deleting = useApiMutation({
    send: () => deletePasskey({ api, authenticator }, passkey.id),
    onSuccess: async ({ _tag }) => {
      if (_tag === "Cancelled") {
        return;
      }

      await refresh(PASSKEYS_QUERY_KEY);

      if (_tag === "Deleted") {
        onClose();
        toast.show({ tone: "success", message: t("passkeys.deleted") });
      } else {
        toast.show({
          id: FAILURE_TOAST_ID,
          tone: "danger",
          message: t(toDeleteFailure(_tag)),
        });
      }
    },
    onError: () => {
      toast.show({
        id: FAILURE_TOAST_ID,
        tone: "danger",
        message: t(toDeleteFailure("Unexpected")),
      });
    },
  });

  return (
    <Dialog
      isOpen={isOpen}
      isPending={deleting.isPending}
      onOpenChange={(open) => {
        if (!open) {
          close();
        }
      }}
      title={t("passkeys.deleteTitle", { name: passkey.name })}
    >
      <Text>{t("passkeys.deleteDescription")}</Text>
      <HStack gap={2} justify="end">
        <Button isDisabled={deleting.isPending} onPress={close}>
          {t("passkeys.cancel")}
        </Button>
        <Button
          pendingLabel={t("ui.pending")}
          isPending={deleting.isPending}
          onPress={() => {
            toast.close(FAILURE_TOAST_ID);
            deleting.mutate();
          }}
          tone="danger"
        >
          {t("passkeys.delete")}
        </Button>
      </HStack>
    </Dialog>
  );
};
