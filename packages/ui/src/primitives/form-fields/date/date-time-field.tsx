import type { ReactNode } from "react";

import { FieldDescription } from "@analemma/ui/primitives/form-fields/parts/field-description";
import { FieldErrorMessage } from "@analemma/ui/primitives/form-fields/parts/field-error-message";
import { FieldLabel } from "@analemma/ui/primitives/form-fields/parts/field-label";

import { DateInput } from "./date-input";
import { DateTimeRoot, type DateTimeRootProps } from "./date-time-root";
import { useDateDraft } from "./hooks/use-date-draft";

/** ラベル付きの日時の入力欄に渡す値。 */
export type DateTimeFieldProps = Omit<
  DateTimeRootProps,
  "children" | "incomplete" | "isInvalid" | "isRequired" | "name"
> & {
  /** フォームのキー。 */
  name: string;
  /** ラベル。 */
  label: string;
  /** 入力が要ることを示す文言。 */
  requiredLabel?: string | undefined;
  /** 入力が任意であることを示す文言。 */
  optionalLabel?: string | undefined;
  /** 年・月・日・時・分が埋まっていないときに出す、誤りの知らせ。 */
  incompleteMessage: string;
  /** 補足。 */
  description?: string | undefined;
  /** focus が外れたときに呼ぶ関数。 */
  onBlur?: (() => void) | undefined;
  /** 未確定の入力の有無が変わったときに呼ぶ関数。 */
  onUncommittedChange?: ((uncommitted: boolean) => void) | undefined;
  /** 呼び出し元から渡す誤りの知らせ。 */
  errorMessage?: string | undefined;
};

/** ラベルと補足と誤りの知らせを持つ、分まで選ぶ日時の入力欄。 */
export const DateTimeField = ({
  name,
  label,
  description,
  errorMessage,
  value,
  isDisabled,
  requiredLabel,
  optionalLabel,
  incompleteMessage,
  isReadOnly,
  onBlur,
  onChange,
  onUncommittedChange,
  validationBehavior,
  className,
}: DateTimeFieldProps): ReactNode => {
  const draft = useDateDraft({ value, onBlur, onChange });

  const message = draft.incomplete ? incompleteMessage : errorMessage;

  return (
    <DateTimeRoot
      className={className}
      incomplete={draft.incomplete}
      isDisabled={isDisabled}
      isInvalid={message === undefined ? undefined : true}
      isReadOnly={isReadOnly}
      isRequired={requiredLabel !== undefined}
      name={name}
      onChange={draft.onChange}
      validationBehavior={validationBehavior}
      value={value}
    >
      <FieldLabel optionalLabel={optionalLabel} requiredLabel={requiredLabel}>
        {label}
      </FieldLabel>
      <DateInput
        onBlur={draft.onBlur}
        onUncommittedChange={onUncommittedChange}
      />
      {description !== undefined && (
        <FieldDescription>{description}</FieldDescription>
      )}
      <FieldErrorMessage>{message}</FieldErrorMessage>
    </DateTimeRoot>
  );
};
