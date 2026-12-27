import { useSelector } from "@tanstack/react-form";
import type { ReactNode } from "react";

import {
  DateTimeField,
  type DateTimeFieldProps,
} from "@analemma/ui/primitives/form-fields";

import { useChangedLabel } from "./changed-fields/hooks/use-changed-label";
import { useFieldContext } from "./hooks/use-field-context";
import { useFieldError } from "./hooks/use-field-error";
import { useIsSubmitting } from "./hooks/use-is-submitting";
import { useUncommittedInputField } from "./hooks/use-uncommitted-input-field";

import { useTranslate } from "@/i18n/use-translate";

type Props = Pick<
  DateTimeFieldProps,
  "description" | "isDisabled" | "isReadOnly" | "label"
> & {
  /** 入力が要るか。 */
  isRequired?: boolean | undefined;
};

/** TanStack Form につないだ、分まで選ぶ日時の入力欄。 */
export const AppDateTimeField = (props: Props): ReactNode => {
  const field = useFieldContext<string | null>();
  const changedLabel = useChangedLabel(field.name);
  const value = useSelector(field.store, (state) => state.value);
  const errorMessage = useFieldError();
  const isSubmitting = useIsSubmitting();
  const uncommittedRef = useUncommittedInputField(field.name);
  const t = useTranslate();

  return (
    <DateTimeField
      description={props.description}
      isDisabled={props.isDisabled}
      isReadOnly={isSubmitting || props.isReadOnly === true}
      changedLabel={changedLabel}
      optionalLabel={props.isRequired === true ? undefined : t("ui.optional")}
      requiredLabel={props.isRequired === true ? t("ui.required") : undefined}
      incompleteMessage={t("ui.dateTimeField.incomplete")}
      label={props.label}
      errorMessage={errorMessage}
      name={field.name}
      onBlur={field.handleBlur}
      onChange={field.handleChange}
      uncommittedRef={uncommittedRef}
      validationBehavior="aria"
      value={value ?? null}
    />
  );
};
