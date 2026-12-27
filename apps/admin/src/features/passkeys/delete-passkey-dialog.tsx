import type { ReactNode } from "react";

import { useToast } from "@analemma/ui/primitives/overlays";

import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { ConfirmDialog } from "@/components/confirm-dialog/ui/confirm-dialog";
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

const FAILURE_TOAST_ID = "delete-passkey";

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
    <ConfirmDialog
      confirmLabel={t("passkeys.delete")}
      description={t("passkeys.deleteDescription")}
      isOpen={isOpen}
      isPending={deleting.isPending}
      onCancel={close}
      onConfirm={() => {
        toast.close(FAILURE_TOAST_ID);
        deleting.mutate();
      }}
      title={t("passkeys.deleteTitle", { name: passkey.name })}
    />
  );
};
