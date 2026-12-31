import type { ReactNode } from "react";

import { deployTokenName } from "@analemma/contract";
import { HStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";

import { checkAfterSubmit, useAppForm } from "@/components/forms";
import { createFieldGuide } from "@/components/forms/logic/field-guide";
import { checkDeployTokenName } from "@/features/deploy-tokens/issue/logic/check-deploy-token-name";
import { useLocale, useTranslate } from "@/i18n/use-translate";

/** 名前を入れて発行のリクエストを送るフォームに渡す値。 */
type Props = {
  /** 発行のリクエストを送信中か。 */
  isPending: boolean;
  /** 名前を受け取り、発行のリクエストを送る関数。 */
  onIssue: (name: string) => void;
  /** Dialog を閉じる関数。 */
  onClose: () => void;
};

/** トークンの名前を入れて、発行のリクエストを送るフォーム。 */
export const IssueForm = ({
  isPending,
  onIssue,
  onClose,
}: Props): ReactNode => {
  const t = useTranslate();
  const guide = createFieldGuide(t, useLocale());

  const form = useAppForm({
    canSubmitWhenInvalid: true,
    defaultValues: { name: "" },
    onSubmit: ({ value }) => {
      onIssue(value.name);
    },
  });

  return (
    <form.AppForm>
      <form.Form isPending={isPending}>
        <form.AppField
          name="name"
          validators={{
            onChange: checkAfterSubmit((value: string) => {
              const problem = checkDeployTokenName(value);

              return problem === undefined ? undefined : t(problem);
            }),
          }}
        >
          {(field) => (
            <field.TextField
              autoComplete="off"
              description={guide(deployTokenName, {
                hint: t("deployTokens.guide.name"),
              })}
              isRequired
              label={t("deployTokens.name")}
            />
          )}
        </form.AppField>
        <HStack gap={2} justify="end">
          <Button isDisabled={isPending} onPress={onClose}>
            {t("deployTokens.cancel")}
          </Button>
          <Button
            pendingLabel={t("ui.pending")}
            isPending={isPending}
            tone="primary"
            type="submit"
          >
            {t("deployTokens.issue")}
          </Button>
        </HStack>
      </form.Form>
    </form.AppForm>
  );
};
