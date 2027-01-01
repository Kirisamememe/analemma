import { parseDate, type CalendarDate } from "@internationalized/date";
import { useMemo, type ReactNode, type Ref } from "react";
import { DateField as AriaDateField } from "react-aria-components";

import type { ClassName } from "@analemma/ui/merge";
import { fieldRoot } from "@analemma/ui/primitives/form-fields/field-control";
import { FieldDescription } from "@analemma/ui/primitives/form-fields/parts/field-description";
import { FieldErrorMessage } from "@analemma/ui/primitives/form-fields/parts/field-error-message";
import { FieldLabel } from "@analemma/ui/primitives/form-fields/parts/field-label";
import type { UncommittedInputHandle } from "@analemma/ui/primitives/form-fields/parts/uncommitted-input";

import { DateInput } from "./date-input";
import { useDateDraft } from "./hooks/use-date-draft";

/** 日付の入力欄に渡す値。 */
export type DateFieldProps = {
  /** フォームのキー。 */
  name: string;
  /** ラベル。 */
  label: string;
  /** 補足。 */
  description?: string | undefined;
  /** 最初に入れておく日付(`YYYY-MM-DD`)。 */
  defaultValue?: string | undefined;
  /** 呼び出し元で管理する日付。 */
  value?: string | null | undefined;
  /** 必須であることを示す文言。 */
  requiredLabel?: string | undefined;
  /** 入力が任意であることを示す文言。 */
  optionalLabel?: string | undefined;
  /** 値を変えたことを示す文言。 */
  changedLabel?: string | undefined;
  /** 年・月・日が埋まっていないときに出す、エラーメッセージ。 */
  incompleteMessage: string;
  /** 無効か。 */
  isDisabled?: boolean | undefined;
  /** 読み取り専用か。 */
  isReadOnly?: boolean | undefined;
  /** 入力の検証に使う React Aria Components の指定。 */
  validationBehavior?: "aria" | "native" | undefined;
  /** 日付が変わったときに呼ぶ関数。 */
  onChange?: ((value: string | null) => void) | undefined;
  /** focus が外れたときに呼ぶ関数。 */
  onBlur?: (() => void) | undefined;
  /** 確定前の入力があるかを調べるための ref。 */
  uncommittedRef?: Ref<UncommittedInputHandle> | undefined;
  /** 呼び出し元から渡すエラーメッセージ。 */
  errorMessage?: string | undefined;
  /** 送る前に日付を確かめる関数。 */
  validate?: ((value: string) => string | undefined) | undefined;
  /** 外から足すクラス名。 */
  className?: ClassName | undefined;
};

/** ラベルと補足とエラーメッセージを持つ、日付の入力欄。 */
export const DateField = ({
  name,
  label,
  description,
  defaultValue,
  value,
  requiredLabel,
  optionalLabel,
  changedLabel,
  incompleteMessage,
  isDisabled = false,
  isReadOnly = false,
  validationBehavior,
  onChange,
  onBlur,
  uncommittedRef,
  errorMessage,
  validate,
  className,
}: DateFieldProps): ReactNode => {
  const draft = useDateDraft({ value, onBlur, onChange });

  const date = useMemo(
    () => (value === undefined || value === null ? value : parseDate(value)),
    [value],
  );

  const defaultDate = useMemo(
    () => (defaultValue === undefined ? null : parseDate(defaultValue)),
    [defaultValue],
  );

  const message = draft.incomplete ? incompleteMessage : errorMessage;
  const behavior = draft.incomplete ? "native" : validationBehavior;

  const fieldState = {
    ...(changedLabel === undefined ? {} : { "data-changed": true }),
    ...(message === undefined ? {} : { isInvalid: true }),
    ...(behavior === undefined ? {} : { validationBehavior: behavior }),
    ...(date === undefined ? {} : { value: date }),
  };

  return (
    <AriaDateField<CalendarDate>
      className={fieldRoot({ className })}
      defaultValue={defaultDate}
      granularity="day"
      hourCycle={24} // 言語を替えても、入力途中の値を作り直させない
      isDisabled={isDisabled}
      isReadOnly={isReadOnly}
      isRequired={requiredLabel !== undefined}
      name={name}
      onChange={(next) => {
        draft.onChange(next?.toString() ?? null);
      }}
      validate={(next) => validate?.(next.toString())}
      {...fieldState}
    >
      <FieldLabel
        changedLabel={changedLabel}
        optionalLabel={optionalLabel}
        requiredLabel={requiredLabel}
      >
        {label}
      </FieldLabel>
      <DateInput onBlur={draft.onBlur} uncommittedRef={uncommittedRef} />
      {description !== undefined && (
        <FieldDescription>{description}</FieldDescription>
      )}
      <FieldErrorMessage>{message}</FieldErrorMessage>
    </AriaDateField>
  );
};
