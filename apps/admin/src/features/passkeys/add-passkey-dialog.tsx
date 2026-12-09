import type { ReactNode } from "react";

import { passkeyName } from "@analemma/contract";
import { HStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Dialog, useToast } from "@analemma/ui/primitives/overlays";
import { Text } from "@analemma/ui/typography";

import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { checkAfterSubmit, useAppForm } from "@/components/forms";
import { createFieldGuide } from "@/components/forms/logic/field-guide";
import { checkPasskeyName } from "@/components/logic/check-passkey-name";
import { toastId } from "@/components/logic/toast-id";
import { toAddFailure } from "@/features/passkeys/logic/to-passkey-notice";
import { addPasskey } from "@/features/passkeys/queries/add-passkey";
import { PASSKEYS_QUERY_KEY } from "@/features/passkeys/queries/passkeys-query";
import { useLocale, useTranslate } from "@/i18n/use-translate";

/** パスキーを追加する Dialog に渡す値。 */
type Props = {
  /** 開いているか。 */
  isOpen: boolean;
  /** 閉じる関数。 */
  onClose: () => void;
};

const FAILURE_TOAST_ID = toastId("add-passkey");

/** 再認証をしてから、新しいパスキーを追加する Dialog。 */
export const AddPasskeyDialog = ({ isOpen, onClose }: Props): ReactNode => {
  const t = useTranslate();
  const guide = createFieldGuide(t, useLocale());
  const toast = useToast();

  const close = (): void => {
    toast.close(FAILURE_TOAST_ID);
    onClose();
  };

  const { refresh } = useApiCache();
  const { api, authenticator } = useAppContext();

  const adding = useApiMutation({
    send: (name: string) => addPasskey({ api, authenticator }, name),
    onSuccess: async ({ _tag }) => {
      if (_tag === "Cancelled") {
        return;
      }

      await refresh(PASSKEYS_QUERY_KEY);

      if (_tag === "Added") {
        onClose();
        toast.show({ tone: "success", message: t("passkeys.added") });
      } else {
        toast.show({
          id: FAILURE_TOAST_ID,
          tone: "danger",
          message: t(toAddFailure(_tag)),
        });
      }
    },
    onError: () => {
      toast.show({
        id: FAILURE_TOAST_ID,
        tone: "danger",
        message: t(toAddFailure("Unexpected")),
      });
    },
  });

  const form = useAppForm({
    canSubmitWhenInvalid: true,
    defaultValues: { name: "" },
    onSubmit: ({ value }) => {
      toast.close(FAILURE_TOAST_ID);
      adding.mutate(value.name);
    },
  });

  return (
    <Dialog
      isOpen={isOpen}
      isPending={adding.isPending}
      onOpenChange={(open) => {
        if (!open) {
          close();
        }
      }}
      title={t("passkeys.add")}
    >
      <Text tone="muted">{t("passkeys.addDescription")}</Text>
      <form.AppForm>
        <form.Form isPending={adding.isPending}>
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
                description={guide(passkeyName, {
                  hint: t("enroll.guide.name"),
                })}
                isRequired
                label={t("enroll.name")}
              />
            )}
          </form.AppField>
          <HStack gap={2} justify="end">
            <Button isDisabled={adding.isPending} onPress={close}>
              {t("passkeys.cancel")}
            </Button>
            <Button
              pendingLabel={t("ui.pending")}
              isPending={adding.isPending}
              tone="primary"
              type="submit"
            >
              {t("passkeys.add")}
            </Button>
          </HStack>
        </form.Form>
      </form.AppForm>
    </Dialog>
  );
};
