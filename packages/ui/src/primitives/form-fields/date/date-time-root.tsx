import {
  getLocalTimeZone,
  now,
  parseAbsoluteToLocal,
  type ZonedDateTime,
} from "@internationalized/date";
import { useMemo, useState, type ReactNode } from "react";
import { DateField as AriaDateField } from "react-aria-components";

import type { ClassName } from "@analemma/ui/merge";
import { fieldRoot } from "@analemma/ui/primitives/form-fields/field-control";

/** 日時の入力に渡す値。 */
export type DateTimeInputProps = {
  /** フォームのキー。 */
  name?: string | undefined;
  /** 呼び出し元で管理する日時(時差付きの ISO 8601)。 */
  value?: string | null | undefined;
  /** 入力が要るか。 */
  isRequired?: boolean | undefined;
  /** 無効か。 */
  isDisabled?: boolean | undefined;
  /** 読み取り専用か。 */
  isReadOnly?: boolean | undefined;
  /** 誤りがあるか。 */
  isInvalid?: boolean | undefined;
  /** 日時が変わったときに、UTC の ISO 8601 を渡して呼ぶ関数。 */
  onChange?: ((value: string | null) => void) | undefined;
  /** focus が外れたときに呼ぶ関数。 */
  onBlur?: (() => void) | undefined;
  /** 未確定の入力の有無が変わったときに呼ぶ関数。 */
  onUncommittedChange?: ((uncommitted: boolean) => void) | undefined;
  /** 入力の検証に使う React Aria Components の指定。 */
  validationBehavior?: "aria" | "native" | undefined;
  /** 外から足すクラス名。 */
  className?: ClassName | undefined;
};

type Props = Omit<DateTimeInputProps, "onBlur" | "onUncommittedChange"> & {
  /** 日時が未完か。 */
  incomplete: boolean;
  /** 日時の入力を構成する部品。 */
  children: ReactNode;
};

/** ブラウザの時間帯で分まで編集する日時の状態と関連付けを、子の部品に渡す。 */
export const DateTimeRoot = ({
  name,
  value,
  isRequired = false,
  isDisabled = false,
  isReadOnly = false,
  isInvalid,
  incomplete,
  onChange,
  validationBehavior,
  className,
  children,
}: Props): ReactNode => {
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

  const invalid = incomplete ? true : isInvalid;
  const behavior = incomplete ? "native" : validationBehavior;

  const state = {
    ...(name === undefined ? {} : { name }),
    ...(dateTime === undefined ? {} : { value: dateTime }),
    ...(invalid === undefined ? {} : { isInvalid: invalid }),
    ...(behavior === undefined ? {} : { validationBehavior: behavior }),
  };

  return (
    <AriaDateField<ZonedDateTime>
      className={fieldRoot({ className })}
      granularity="minute"
      hideTimeZone
      hourCycle={24} // 言語を替えても、入力途中の値を作り直させない
      isDisabled={isDisabled}
      isReadOnly={isReadOnly}
      isRequired={isRequired}
      placeholderValue={placeholder}
      onChange={(next) => {
        onChange?.(next?.toAbsoluteString() ?? null);
      }}
      {...state}
    >
      {children}
    </AriaDateField>
  );
};
