import type { ReactNode } from "react";
import { Group, NumberField as AriaNumberField } from "react-aria-components";

import type { ClassName } from "@analemma/ui/merge";
import {
  fieldControl,
  fieldRoot,
} from "@analemma/ui/primitives/form-fields/field-control";
import { FieldDescription } from "@analemma/ui/primitives/form-fields/parts/field-description";
import { FieldErrorMessage } from "@analemma/ui/primitives/form-fields/parts/field-error-message";
import { FieldLabel } from "@analemma/ui/primitives/form-fields/parts/field-label";

import { NumberInput } from "./number-input";
import { StepButton } from "./step-button";

const FORMAT_OPTIONS: Intl.NumberFormatOptions = {
  maximumSignificantDigits: 17,
  useGrouping: false,
};

/** 数値の入力欄に渡す値。 */
export type NumberFieldProps = {
  /** 入力欄の名前(フォームのキー)。 */
  name: string;
  /** 入力欄のラベル。 */
  label: string;
  /** 入力欄の補足。 */
  description?: string | undefined;
  /** 最初に入れておく値。 */
  defaultValue?: number;
  /** 入力が要ることを示す文言。 */
  requiredLabel?: string | undefined;
  /** 入力が任意であることを示す文言。 */
  optionalLabel?: string | undefined;
  /** 値を減らすボタンの、アクセシブルな名前。 */
  decrementLabel: string;
  /** 値を増やすボタンの、アクセシブルな名前。 */
  incrementLabel: string;
  /** 入力欄が無効か。 */
  isDisabled?: boolean | undefined;
  /** 読み取り専用か。 */
  isReadOnly?: boolean | undefined;
  /** 入力欄の検証の伝え方。 */
  validationBehavior?: "aria" | "native";
  /** 呼び出し元で管理する入力値。 */
  value?: number;
  /** 入力値が変わったときに呼ぶ関数。 */
  onChange?: (value: number) => void;
  /** 入力欄から focus が外れたときに呼ぶ関数。 */
  onBlur?: () => void;
  /** 未確定の入力の有無が変わったときに呼ぶ関数。 */
  onUncommittedChange?: ((uncommitted: boolean) => void) | undefined;
  /** 呼び出し元から渡す誤りの知らせ。 */
  errorMessage?: string | undefined;
  /** 送る前に値を確かめ、誤りの知らせを返す関数(合っていれば undefined)。 */
  validate?: (value: number) => string | undefined;
  /** 外から足すクラス名。 */
  className?: ClassName | undefined;
};

/** 数値の入力欄。 */
export const NumberField = ({
  name,
  label,
  description,
  defaultValue = Number.NaN,
  requiredLabel,
  optionalLabel,
  decrementLabel,
  incrementLabel,
  isDisabled = false,
  isReadOnly = false,
  validationBehavior,
  value,
  onChange,
  onBlur,
  onUncommittedChange,
  errorMessage,
  validate,
  className,
}: NumberFieldProps): ReactNode => {
  const fieldState = {
    ...(errorMessage === undefined ? {} : { isInvalid: true }),
    ...(validationBehavior === undefined ? {} : { validationBehavior }),
    ...(value === undefined ? {} : { value }),
  };

  return (
    <AriaNumberField
      className={fieldRoot({ className })}
      decrementAriaLabel={decrementLabel}
      defaultValue={defaultValue}
      formatOptions={FORMAT_OPTIONS}
      incrementAriaLabel={incrementLabel}
      isDisabled={isDisabled}
      isReadOnly={isReadOnly}
      isRequired={requiredLabel !== undefined}
      isWheelDisabled
      name={name}
      onBlur={() => {
        onBlur?.();
      }}
      onChange={(next) => {
        onChange?.(next);
      }}
      validate={(next) => validate?.(next)}
      {...fieldState}
    >
      <FieldLabel optionalLabel={optionalLabel} requiredLabel={requiredLabel}>
        {label}
      </FieldLabel>
      <Group
        className={fieldControl({
          className:
            "flex h-field items-stretch overflow-hidden focus-within:focus-ring",
        })}
      >
        <NumberInput
          committed={value}
          onUncommittedChange={onUncommittedChange}
        />
        <StepButton slot="decrement" />
        <StepButton slot="increment" />
      </Group>
      {description !== undefined && (
        <FieldDescription>{description}</FieldDescription>
      )}
      <FieldErrorMessage>{errorMessage}</FieldErrorMessage>
    </AriaNumberField>
  );
};
