import type { ReactNode } from "react";

import { passkeyName } from "@analemma/contract";
import { HStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Dialog, useToast } from "@analemma/ui/primitives/overlays";

import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { checkAfterSubmit, useAppForm } from "@/components/forms";
import { createFieldGuide } from "@/components/forms/logic/field-guide";
import { checkPasskeyName } from "@/components/logic/check-passkey-name";
import { toastId } from "@/components/logic/toast-id";
import type { PasskeySummary } from "@/features/passkeys/passkey-row";
import { PASSKEYS_QUERY_KEY } from "@/features/passkeys/queries/passkeys-query";
import { renamePasskey } from "@/features/passkeys/queries/rename-passkey";
import { useLocale, useTranslate } from "@/i18n/use-translate";

/** パスキーの名前を変更する Dialog に渡す値。 */
type Props = {
  /** 開いているか。 */
  isOpen: boolean;
  /** 名前を変更するパスキー。 */
  passkey: PasskeySummary;
  /** 閉じる関数。 */
  onClose: () => void;
};

const FAILURE_TOAST_ID = toastId("rename-passkey");

/** パスキーの名前を変更する Dialog。 */
export const RenamePasskeyDialog = ({
  isOpen,
  passkey,
  onClose,
}: Props): ReactNode => {
  const t = useTranslate();
  const guide = createFieldGuide(t, useLocale());
  const toast = useToast();

  const close = (): void => {
    toast.close(FAILURE_TOAST_ID);
    onClose();
  };

  const { refresh } = useApiCache();
  const { api } = useAppContext();

  const renaming = useApiMutation({
    send: (name: string) => renamePasskey(api, { id: passkey.id, name }),
    onSuccess: async ({ _tag }) => {
      await refresh(PASSKEYS_QUERY_KEY);

      if (_tag === "Renamed") {
        onClose();
        toast.show({ tone: "success", message: t("passkeys.renamed") });
      } else {
        toast.show({
          id: FAILURE_TOAST_ID,
          tone: "danger",
          message: t("passkeys.notFound"),
        });
      }
    },
    onError: () => {
      toast.show({
        id: FAILURE_TOAST_ID,
        tone: "danger",
        message: t("passkeys.failed"),
      });
    },
  });

  const form = useAppForm({
    canSubmitWhenInvalid: true,
    defaultValues: { name: passkey.name },
    onSubmit: ({ value }) => {
      toast.close(FAILURE_TOAST_ID);
      renaming.mutate(value.name);
    },
  });

  return (
    <Dialog
      isOpen={isOpen}
      isPending={renaming.isPending}
      onOpenChange={(open) => {
        if (!open) {
          close();
        }
      }}
      title={t("passkeys.renameTitle")}
    >
      <form.AppForm>
        <form.Form isPending={renaming.isPending}>
          <form.AppField
            name="name"
            validators={{
              onChange: checkAfterSubmit((value: string) => {
                const problem = checkPasskeyName(value);

                return problem === undefined ? undefined : t(problem);
              }),
            }}
          >
            {(field) => (
              <field.TextField
                autoComplete="off"
                description={guide(passkeyName)}
                isRequired
                label={t("enroll.name")}
              />
            )}
          </form.AppField>
          <HStack gap={2} justify="end">
            <Button isDisabled={renaming.isPending} onPress={close}>
              {t("passkeys.cancel")}
            </Button>
            <Button
              pendingLabel={t("ui.pending")}
              isPending={renaming.isPending}
              tone="primary"
              type="submit"
            >
              {t("passkeys.save")}
            </Button>
          </HStack>
        </form.Form>
      </form.AppForm>
    </Dialog>
  );
};
