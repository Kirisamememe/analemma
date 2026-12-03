import type { ReactNode } from "react";

import { passkeyName } from "@analemma/contract";
import { TextField } from "@analemma/ui/primitives/form-fields";

import { createFieldGuide } from "./forms/logic/field-guide";
import { checkPasskeyName } from "./logic/check-passkey-name";

import { useLocale, useTranslate } from "@/i18n/use-translate";

/** パスキーの名前の入力欄に渡す値。 */
type PasskeyNameFieldProps = {
  /** 名前の変更を始めるときに入っている名前。 */
  defaultValue?: string;
  /** 入力できる文字数の上限。 */
  maxLength?: number | undefined;
  /** 名前の付け方の補足を出すか。 */
  showDescription?: boolean;
};

/** パスキーの名前を入力し、contract の決まりに合うか確かめる欄。 */
export const PasskeyNameField = ({
  defaultValue = "",
  maxLength,
  showDescription = false,
}: PasskeyNameFieldProps): ReactNode => {
  const t = useTranslate();
  const guide = createFieldGuide(t, useLocale());

  return (
    <TextField
      autoComplete="off"
      defaultValue={defaultValue}
      description={guide(
        passkeyName,
        showDescription ? { hint: t("enroll.guide.name") } : undefined,
      )}
      requiredLabel={t("ui.required")}
      label={t("enroll.name")}
      maxLength={maxLength}
      name="name"
      validate={(value) => {
        const problem = checkPasskeyName(value);

        return problem === undefined ? undefined : t(problem);
      }}
    />
  );
};
