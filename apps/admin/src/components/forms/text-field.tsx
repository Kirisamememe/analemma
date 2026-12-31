import { useSelector } from "@tanstack/react-form";
import type { ReactNode } from "react";

import {
  TextField,
  type TextFieldProps,
} from "@analemma/ui/primitives/form-fields";

import { useChangedLabel } from "./changed-fields/hooks/use-changed-label";
import { useFieldContext } from "./hooks/use-field-context";
import { useFieldError } from "./hooks/use-field-error";
import { useIsSubmitting } from "./hooks/use-is-submitting";

import { useTranslate } from "@/i18n/use-translate";

type Props = Pick<
  TextFieldProps,
  | "autoComplete"
  | "autoFocus"
  | "inputRef"
  | "description"
  | "isReadOnly"
  | "label"
  | "maxLength"
  | "placeholder"
> & {
  /** 入力が必須か。 */
  isRequired?: boolean | undefined;
};

/** TanStack Form につないだ1行の入力欄。 */
export const AppTextField = ({
  autoComplete,
  autoFocus,
  inputRef,
  description,
  isReadOnly,
  isRequired,
  label,
  maxLength,
  placeholder,
}: Props): ReactNode => {
  const field = useFieldContext<string | undefined>();
  const changedLabel = useChangedLabel(field.name);
  const value = useSelector(field.store, (state) => state.value);
  const errorMessage = useFieldError();
  const isSubmitting = useIsSubmitting();
  const t = useTranslate();

  return (
    <TextField
      autoComplete={autoComplete}
      autoFocus={autoFocus}
      description={description}
      errorMessage={errorMessage}
      inputRef={inputRef}
      isReadOnly={isSubmitting || isReadOnly === true}
      changedLabel={changedLabel}
      optionalLabel={isRequired === true ? undefined : t("ui.optional")}
      requiredLabel={isRequired === true ? t("ui.required") : undefined}
      label={label}
      maxLength={maxLength}
      name={field.name}
      placeholder={placeholder}
      onBlur={field.handleBlur}
      onChange={field.handleChange}
      validationBehavior="aria"
      value={value ?? ""}
    />
  );
};
