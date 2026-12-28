import {
  getLocalTimeZone,
  now,
  parseAbsoluteToLocal,
  type ZonedDateTime,
} from "@internationalized/date";
import { useMemo, useState, type ReactNode, type Ref } from "react";
import { DateField as AriaDateField } from "react-aria-components";

import type { ClassName } from "@analemma/ui/merge";
import { fieldRoot } from "@analemma/ui/primitives/form-fields/field-control";
import { FieldDescription } from "@analemma/ui/primitives/form-fields/parts/field-description";
import { FieldErrorMessage } from "@analemma/ui/primitives/form-fields/parts/field-error-message";
import { FieldLabel } from "@analemma/ui/primitives/form-fields/parts/field-label";
import type { UncommittedInputHandle } from "@analemma/ui/primitives/form-fields/parts/uncommitted-input";

import { DateInput } from "./date-input";
import { useDateDraft } from "./hooks/use-date-draft";

/** 日時の入力欄に渡す値。 */
export type DateTimeFieldProps = {
  /** フォームのキー。 */
  name: string;
  /** ラベル。 */
  label: string;
  /** 補足。 */
  description?: string | undefined;
  /** 呼び出し元で管理する日時(時差付きの ISO 8601)。 */
  value?: string | null | undefined;
  /** 入力が要ることを示す文言。 */
  requiredLabel?: string | undefined;
  /** 入力が任意であることを示す文言。 */
  optionalLabel?: string | undefined;
  /** 値を変えたことを示す文言。 */
  changedLabel?: string | undefined;
  /** 年・月・日・時・分が埋まっていないときに出す、誤りの知らせ。 */
  incompleteMessage: string;
  /** 無効か。 */
  isDisabled?: boolean | undefined;
  /** 読み取り専用か。 */
  isReadOnly?: boolean | undefined;
  /** 入力の検証に使う React Aria Components の指定。 */
  validationBehavior?: "aria" | "native" | undefined;
  /** 日時が変わったときに、UTC の ISO 8601 を渡して呼ぶ関数。 */
  onChange?: ((value: string | null) => void) | undefined;
  /** focus が外れたときに呼ぶ関数。 */
  onBlur?: (() => void) | undefined;
  /** 確定前の入力があるかを尋ねるための ref。 */
  uncommittedRef?: Ref<UncommittedInputHandle> | undefined;
  /** 呼び出し元から渡す誤りの知らせ。 */
  errorMessage?: string | undefined;
  /** 外から足すクラス名。 */
  className?: ClassName | undefined;
};

/** ラベルと補足と誤りの知らせを持ち、ブラウザの時間帯で分まで選ぶ日時の入力欄。 */
export const DateTimeField = ({
  name,
  label,
  description,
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
  className,
}: DateTimeFieldProps): ReactNode => {
  const draft = useDateDraft({ value, onBlur, onChange });

  const dateTime = useMemo(
    () =>
      value === undefined || value === null
        ? value
        : parseAbsoluteToLocal(value),
    [value],
  );

  const [placeholder] = useState(() =>
    now(getLocalTimeZone()).set({
      hour: 0,
      minute: 0,
      second: 0,
      millisecond: 0,
    }),
  ); // 空の欄に打ち始めても、時間帯の付いた日時にする

  const message = draft.incomplete ? incompleteMessage : errorMessage;
  const behavior = draft.incomplete ? "native" : validationBehavior;

  const fieldState = {
    ...(changedLabel === undefined ? {} : { "data-changed": true }),
    ...(message === undefined ? {} : { isInvalid: true }),
    ...(behavior === undefined ? {} : { validationBehavior: behavior }),
    ...(dateTime === undefined ? {} : { value: dateTime }),
  };

  return (
    <AriaDateField<ZonedDateTime>
      className={fieldRoot({ className })}
      granularity="minute"
      hideTimeZone
      hourCycle={24} // 言語を替えても、入力途中の値を作り直させない
      isDisabled={isDisabled}
      isReadOnly={isReadOnly}
      isRequired={requiredLabel !== undefined}
      name={name}
      onChange={(next) => {
        draft.onChange(next?.toAbsoluteString() ?? null);
      }}
      placeholderValue={placeholder}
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
