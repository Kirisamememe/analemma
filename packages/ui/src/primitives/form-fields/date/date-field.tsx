import type { ReactNode } from "react";

import { FieldDescription } from "@analemma/ui/primitives/form-fields/parts/field-description";
import { FieldErrorMessage } from "@analemma/ui/primitives/form-fields/parts/field-error-message";
import { FieldLabel } from "@analemma/ui/primitives/form-fields/parts/field-label";

import { DateInput } from "./date-input";
import { DateRoot, type DateRootProps } from "./date-root";
import { useDateDraft } from "./hooks/use-date-draft";

/** ラベル付きの日付の入力欄に渡す値。 */
export type DateFieldProps = Omit<
  DateRootProps,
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
  /** 年・月・日が埋まっていないときに出す、誤りの知らせ。 */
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

/** ラベルと補足と誤りの知らせを持つ、日付の入力欄。 */
export const DateField = ({
  name,
  label,
  description,
  errorMessage,
  defaultValue,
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
  validate,
  className,
}: DateFieldProps): ReactNode => {
  const draft = useDateDraft({ value, onBlur, onChange });

  const message = draft.incomplete ? incompleteMessage : errorMessage;

  return (
    <DateRoot
      className={className}
      defaultValue={defaultValue}
      incomplete={draft.incomplete}
      isDisabled={isDisabled}
      isInvalid={message === undefined ? undefined : true}
      isReadOnly={isReadOnly}
      isRequired={requiredLabel !== undefined}
      name={name}
      onChange={draft.onChange}
      validate={validate}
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
    </DateRoot>
  );
};
