import { useSelector } from "@tanstack/react-form";
import type { ReactNode } from "react";

import {
  TextArea,
  type TextAreaProps,
} from "@analemma/ui/primitives/form-fields";

import { useChangedLabel } from "./changed-fields/hooks/use-changed-label";
import { useFieldContext } from "./hooks/use-field-context";
import { useFieldError } from "./hooks/use-field-error";
import { useIsSubmitting } from "./hooks/use-is-submitting";

import { useTranslate } from "@/i18n/use-translate";

type Props = Pick<
  TextAreaProps,
  | "description"
  | "isDisabled"
  | "isReadOnly"
  | "label"
  | "maxLength"
  | "placeholder"
> & {
  /** 入力が要るか。 */
  isRequired?: boolean | undefined;
};

/** TanStack Form につないだ長いテキストの入力欄。 */
export const AppTextArea = (props: Props): ReactNode => {
  const field = useFieldContext<string | undefined>();
  const changedLabel = useChangedLabel(field.name);
  const value = useSelector(field.store, (state) => state.value);
  const errorMessage = useFieldError();
  const isSubmitting = useIsSubmitting();
  const t = useTranslate();

  return (
    <TextArea
      description={props.description}
      errorMessage={errorMessage}
      isDisabled={props.isDisabled}
      isReadOnly={isSubmitting || props.isReadOnly === true}
      changedLabel={changedLabel}
      optionalLabel={props.isRequired === true ? undefined : t("ui.optional")}
      requiredLabel={props.isRequired === true ? t("ui.required") : undefined}
      label={props.label}
      maxLength={props.maxLength}
      name={field.name}
      placeholder={props.placeholder}
      onBlur={field.handleBlur}
      onChange={field.handleChange}
      validationBehavior="aria"
      value={value ?? ""}
    />
  );
};
