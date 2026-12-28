import type { ReactNode } from "react";
import { CheckboxField } from "react-aria-components";

import type { ClassName } from "@analemma/ui/merge";
import { fieldRoot } from "@analemma/ui/primitives/form-fields/field-control";
import { ChangedBadge } from "@analemma/ui/primitives/form-fields/parts/changed-badge";
import { FieldDescription } from "@analemma/ui/primitives/form-fields/parts/field-description";
import { FieldErrorMessage } from "@analemma/ui/primitives/form-fields/parts/field-error-message";
import { NecessityBadge } from "@analemma/ui/primitives/form-fields/parts/necessity-badge";

import { CheckboxInput } from "./checkbox-input";

/** Checkbox に渡す値。 */
export type CheckboxProps = {
  /** フォームのキー。 */
  name: string;
  /** 箱に添えるテキスト。 */
  label: string;
  /** 補足。 */
  description?: string | undefined;
  /** 最初からチェックしているか。 */
  defaultSelected?: boolean | undefined;
  /** 呼び出し元で管理するチェックの状態。 */
  isSelected?: boolean | undefined;
  /** 入力が要ることを示す文言。 */
  requiredLabel?: string | undefined;
  /** 値を変えたことを示す文言。 */
  changedLabel?: string | undefined;
  /** 無効か。 */
  isDisabled?: boolean | undefined;
  /** 読み取り専用か。 */
  isReadOnly?: boolean | undefined;
  /** 入力の検証に使う React Aria Components の指定。 */
  validationBehavior?: "aria" | "native" | undefined;
  /** チェックの状態が変わったときに呼ぶ関数。 */
  onChange?: ((value: boolean) => void) | undefined;
  /** focus が外れたときに呼ぶ関数。 */
  onBlur?: (() => void) | undefined;
  /** 呼び出し元から渡す誤りの知らせ。 */
  errorMessage?: string | undefined;
  /** 外から足すクラス名。 */
  className?: ClassName | undefined;
};

/** 補足と誤りの知らせを持つ Checkbox。 */
export const Checkbox = ({
  name,
  label,
  description,
  defaultSelected = false,
  isSelected,
  requiredLabel,
  changedLabel,
  isDisabled = false,
  isReadOnly = false,
  validationBehavior,
  onChange,
  onBlur,
  errorMessage,
  className,
}: CheckboxProps): ReactNode => {
  const fieldState = {
    ...(changedLabel === undefined ? {} : { "data-changed": true }),
    ...(errorMessage === undefined ? {} : { isInvalid: true }),
    ...(validationBehavior === undefined ? {} : { validationBehavior }),
    ...(isSelected === undefined ? {} : { isSelected }),
  };

  return (
    <CheckboxField
      className={fieldRoot({ className })}
      defaultSelected={defaultSelected}
      isDisabled={isDisabled}
      isReadOnly={isReadOnly}
      isRequired={requiredLabel !== undefined}
      name={name}
      onBlur={() => {
        onBlur?.();
      }}
      onChange={(selected) => {
        onChange?.(selected);
      }}
      value="true"
      {...fieldState}
    >
      <CheckboxInput label={label}>
        {requiredLabel !== undefined && (
          <NecessityBadge necessity="required">{requiredLabel}</NecessityBadge>
        )}
        {changedLabel !== undefined && (
          <ChangedBadge>{changedLabel}</ChangedBadge>
        )}
      </CheckboxInput>
      {description !== undefined && (
        <FieldDescription>{description}</FieldDescription>
      )}
      <FieldErrorMessage>{errorMessage}</FieldErrorMessage>
    </CheckboxField>
  );
};
