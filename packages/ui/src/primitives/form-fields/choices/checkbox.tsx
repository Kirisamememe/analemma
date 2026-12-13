import type { ReactNode } from "react";

import { FieldDescription } from "@analemma/ui/primitives/form-fields/parts/field-description";
import { FieldErrorMessage } from "@analemma/ui/primitives/form-fields/parts/field-error-message";

import { CheckboxControl } from "./checkbox-control";
import { type CheckboxInputProps, CheckboxRoot } from "./checkbox-root";

/** ラベル付きの Checkbox に渡す値。 */
export type CheckboxProps = Omit<
  CheckboxInputProps,
  "aria-label" | "isInvalid" | "isRequired" | "name"
> & {
  /** フォームのキー。 */
  name: string;
  /** ラベル。 */
  label: string;
  /** 入力が要ることを示す文言。 */
  requiredLabel?: string | undefined;
  /** 補足。 */
  description?: string | undefined;
  /** 呼び出し元から渡す誤りの知らせ。 */
  errorMessage?: string | undefined;
};

/** ラベルと補足と誤りの知らせを持つ Checkbox。 */
export const Checkbox = ({
  name,
  label,
  description,
  errorMessage,
  defaultSelected,
  isSelected,
  isDisabled,
  isReadOnly,
  requiredLabel,
  onBlur,
  onChange,
  validationBehavior,
  className,
}: CheckboxProps): ReactNode => (
  <CheckboxRoot
    className={className}
    isInvalid={errorMessage === undefined ? undefined : true}
    name={name}
    defaultSelected={defaultSelected}
    isSelected={isSelected}
    isDisabled={isDisabled}
    isReadOnly={isReadOnly}
    isRequired={requiredLabel !== undefined}
    onBlur={onBlur}
    onChange={onChange}
    validationBehavior={validationBehavior}
  >
    <CheckboxControl label={label} requiredLabel={requiredLabel} />
    {description !== undefined && (
      <FieldDescription>{description}</FieldDescription>
    )}
    <FieldErrorMessage>{errorMessage}</FieldErrorMessage>
  </CheckboxRoot>
);
