import { useSelector } from "@tanstack/react-form";
import type { ReactNode } from "react";

import { Select, type SelectProps } from "@analemma/ui/primitives/form-fields";

import { useChangedLabel } from "./changed-fields/hooks/use-changed-label";
import { useFieldContext } from "./hooks/use-field-context";
import { useFieldError } from "./hooks/use-field-error";
import { useIsSubmitting } from "./hooks/use-is-submitting";

import { useTranslate } from "@/i18n/use-translate";

type Props = Pick<
  SelectProps,
  "description" | "isDisabled" | "label" | "options"
> & {
  /** 入力が必須か。 */
  isRequired?: boolean | undefined;
};

/** TanStack Form につないだ Select。 */
export const AppSelect = (props: Props): ReactNode => {
  const field = useFieldContext<string | null>();
  const changedLabel = useChangedLabel(field.name);
  const value = useSelector(field.store, (state) => state.value);
  const errorMessage = useFieldError();
  const isSubmitting = useIsSubmitting();
  const t = useTranslate();

  return (
    <Select
      description={props.description}
      isDisabled={isSubmitting || props.isDisabled === true}
      changedLabel={changedLabel}
      optionalLabel={props.isRequired === true ? undefined : t("ui.optional")}
      requiredLabel={props.isRequired === true ? t("ui.required") : undefined}
      noneLabel={t("ui.select.none")}
      placeholder={t("ui.select.placeholder")}
      label={props.label}
      options={props.options}
      errorMessage={errorMessage}
      name={field.name}
      onBlur={field.handleBlur}
      onChange={field.handleChange}
      validationBehavior="aria"
      value={value ?? null}
    />
  );
};
