import type { ReactNode } from "react";

import { passkeyName } from "@analemma/contract";
import { Button } from "@analemma/ui/primitives/button";
import { Form } from "@analemma/ui/primitives/form";
import { TextField } from "@analemma/ui/primitives/form-fields";
import { Notice } from "@analemma/ui/primitives/notice";
import { Text } from "@analemma/ui/typography";

import { createFieldGuide } from "@/components/forms/logic/field-guide";
import { checkPasskeyName } from "@/components/logic/check-passkey-name";
import { toEnrollNotice } from "@/features/auth/logic/to-auth-notice";
import type { enroll } from "@/features/auth/queries/enroll";
import { useLocale, useTranslate } from "@/i18n/use-translate";
import { RouteLink } from "@/routes/navigation/route-link";

type Props = {
  /** 登録のリクエストを送信中か。 */
  isPending: boolean;
  /** 今の token で送った登録の結果(まだ送っていなければ無し)。 */
  outcome: Awaited<ReturnType<typeof enroll>>["_tag"] | undefined;
  /** パスキーの名前を受け取って、登録のリクエストを送る関数。 */
  onSubmit: (name: string) => void;
};

/** 最初のパスキーに名前を付けて登録するフォーム。 */
export const EnrollForm = ({
  isPending,
  outcome,
  onSubmit,
}: Props): ReactNode => {
  const t = useTranslate();
  const guide = createFieldGuide(t, useLocale());
  const notice = outcome === undefined ? undefined : toEnrollNotice(outcome);

  return (
    <Form
      isPending={isPending}
      onSubmit={(data) => {
        const name = data.get("name");

        onSubmit(typeof name === "string" ? name : "");
      }}
    >
      <TextField
        autoComplete="off"
        description={guide(passkeyName, { hint: t("enroll.guide.name") })}
        label={t("enroll.name")}
        maxLength={passkeyName.maxLength ?? undefined}
        name="name"
        requiredLabel={t("ui.required")}
        validate={(value) => {
          const problem = checkPasskeyName(value);

          return problem === undefined ? undefined : t(problem);
        }}
      />
      {notice?.place === "Notice" && (
        <Notice tone="danger">{t(notice.message)}</Notice>
      )}
      {outcome === "AlreadyRegistered" && (
        <Text>
          <RouteLink to="/login">{t("enroll.signIn")}</RouteLink>
        </Text>
      )}
      <Button
        pendingLabel={t("ui.pending")}
        isPending={isPending}
        tone="primary"
        type="submit"
      >
        {t("enroll.submit")}
      </Button>
    </Form>
  );
};
