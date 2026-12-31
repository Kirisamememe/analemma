import { useSelector } from "@tanstack/react-form";
import type { ReactNode } from "react";

import {
  NumberField,
  type NumberFieldProps,
} from "@analemma/ui/primitives/form-fields";

import { useChangedLabel } from "./changed-fields/hooks/use-changed-label";
import { useFieldContext } from "./hooks/use-field-context";
import { useFieldError } from "./hooks/use-field-error";
import { useIsSubmitting } from "./hooks/use-is-submitting";
import { useUncommittedInputField } from "./hooks/use-uncommitted-input-field";

import { useTranslate } from "@/i18n/use-translate";

type Props = Pick<
  NumberFieldProps,
  "description" | "isDisabled" | "isReadOnly" | "label"
> & {
  /** 入力が必須か。 */
  isRequired?: boolean | undefined;
};

/** TanStack Form につないだ数値の入力欄。 */
export const AppNumberField = (props: Props): ReactNode => {
  const field = useFieldContext<number | null>();
  const changedLabel = useChangedLabel(field.name);
  const value = useSelector(field.store, (state) => state.value);
  const errorMessage = useFieldError();
  const isSubmitting = useIsSubmitting();
  const uncommittedRef = useUncommittedInputField(field.name);
  const t = useTranslate();

  return (
    <NumberField
      description={props.description}
      errorMessage={errorMessage}
      isDisabled={props.isDisabled}
      isReadOnly={isSubmitting || props.isReadOnly === true}
      changedLabel={changedLabel}
      optionalLabel={props.isRequired === true ? undefined : t("ui.optional")}
      requiredLabel={props.isRequired === true ? t("ui.required") : undefined}
      decrementLabel={t("ui.numberField.decrease", { label: props.label })}
      incrementLabel={t("ui.numberField.increase", { label: props.label })}
      label={props.label}
      name={field.name}
      onBlur={field.handleBlur}
      uncommittedRef={uncommittedRef}
      onChange={(next) => {
        if (!field.form.state.isSubmitting) {
          field.handleChange(Number.isNaN(next) ? null : next);
        }
      }}
      validationBehavior="aria"
      value={value ?? Number.NaN}
    />
  );
};
