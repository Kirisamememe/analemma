import type { ReactNode } from "react";

import { FieldDescription } from "@analemma/ui/primitives/form-fields/parts/field-description";
import { FieldErrorMessage } from "@analemma/ui/primitives/form-fields/parts/field-error-message";
import { FieldLabel } from "@analemma/ui/primitives/form-fields/parts/field-label";

import { SelectInput, type SelectInputProps } from "./select-input";
import { SelectRoot, type SelectRootProps } from "./select-root";

/** ラベル付きの Select に渡す値。 */
export type SelectProps = Omit<
  SelectRootProps,
  | "aria-label"
  | "children"
  | "containPortal"
  | "isChanged"
  | "isInvalid"
  | "isRequired"
  | "name"
> &
  Omit<SelectInputProps, "isRequired"> & {
    /** フォームのキー。 */
    name: string;
    /** ラベル。 */
    label: string;
    /** 必須であることを示す文言。 */
    requiredLabel?: string | undefined;
    /** 入力が任意であることを示す文言。 */
    optionalLabel?: string | undefined;
    /** 値を変えたことを示す文言。 */
    changedLabel?: string | undefined;
    /** 補足。 */
    description?: string | undefined;
    /** 呼び出し元から渡すエラーメッセージ。 */
    errorMessage?: string | undefined;
  };

/** ラベルと補足とエラーメッセージを持つ Select。 */
export const Select = ({
  name,
  label,
  description,
  errorMessage,
  defaultValue,
  value,
  isDisabled,
  requiredLabel,
  optionalLabel,
  changedLabel,
  onBlur,
  onChange,
  validationBehavior,
  options,
  placeholder,
  noneLabel,
  className,
}: SelectProps): ReactNode => (
  <SelectRoot
    className={className}
    isChanged={changedLabel !== undefined}
    isInvalid={errorMessage === undefined ? undefined : true}
    name={name}
    defaultValue={defaultValue}
    value={value}
    isDisabled={isDisabled}
    isRequired={requiredLabel !== undefined}
    onBlur={onBlur}
    onChange={onChange}
    validationBehavior={validationBehavior}
  >
    <FieldLabel
      changedLabel={changedLabel}
      optionalLabel={optionalLabel}
      requiredLabel={requiredLabel}
    >
      {label}
    </FieldLabel>
    <SelectInput
      isRequired={requiredLabel !== undefined}
      noneLabel={noneLabel}
      options={options}
      placeholder={placeholder}
    />
    {description !== undefined && (
      <FieldDescription>{description}</FieldDescription>
    )}
    <FieldErrorMessage>{errorMessage}</FieldErrorMessage>
  </SelectRoot>
);
