import type { ReactNode } from "react";

import { passkeyName } from "@analemma/contract";
import { Cluster } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import {
  Dialog,
  useFailureToast,
  useShowToast,
} from "@analemma/ui/primitives/overlays";
import { Text } from "@analemma/ui/typography";

import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { checkAfterSubmit, useAppForm } from "@/components/forms";
import { createFieldGuide } from "@/components/forms/logic/field-guide";
import { checkPasskeyName } from "@/components/logic/check-passkey-name";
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

/** 再認証をしてから、新しいパスキーを追加する Dialog。 */
export const AddPasskeyDialog = ({ isOpen, onClose }: Props): ReactNode => {
  const t = useTranslate();
  const guide = createFieldGuide(t, useLocale());
  const showToast = useShowToast();
  const failure = useFailureToast();

  const close = (): void => {
    failure.close();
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
        showToast({ tone: "success", message: t("passkeys.added") });
      } else {
        failure.show(t(toAddFailure(_tag)));
      }
    },
    onError: () => {
      failure.show(t(toAddFailure("Unexpected")));
    },
  });

  const form = useAppForm({
    canSubmitWhenInvalid: true,
    defaultValues: { name: "" },
    onSubmit: ({ value }) => {
      failure.close();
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
          <Cluster gap={2} justify="end">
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
          </Cluster>
        </form.Form>
      </form.AppForm>
    </Dialog>
  );
};
