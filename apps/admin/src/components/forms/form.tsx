import { useSelector } from "@tanstack/react-form";
import { type ReactNode, useRef } from "react";

import { Form } from "@analemma/ui/primitives/form";
import { focusFirstInvalidField } from "@analemma/ui/primitives/form-fields";

import {
  ServerErrorContext,
  type ServerErrorStore,
} from "./hooks/server-error-context";
import {
  UncommittedInputContext,
  type UncommittedInputStore,
} from "./hooks/uncommitted-input-context";
import { useFormContext } from "./hooks/use-field-context";

/** TanStack Form につないだフォームに渡す値。 */
type Props = {
  /** このフォームを送るボタンから参照する ID。 */
  id?: string | undefined;
  /** `onSubmit` の後も続く、送っている操作があるか。 */
  isPending?: boolean | undefined;
  /** server が返したエラーを、欄ごとに購読できる store。 */
  serverErrors?: ServerErrorStore | undefined;
  /** 日付・数値の確定前入力の有無を追跡する store。 */
  uncommittedInputs?: UncommittedInputStore | undefined;
  /** 入力欄とボタン。 */
  children: ReactNode;
};

/** TanStack Form で入力を確かめて送るフォーム。 */
export const BoundForm = ({
  id,
  isPending = false,
  serverErrors,
  uncommittedInputs,
  children,
}: Props): ReactNode => {
  const form = useFormContext();
  const element = useRef<HTMLFormElement>(null);
  const isSubmitting = useSelector(form.store, (state) => state.isSubmitting);

  const submit = async (): Promise<void> => {
    await form.handleSubmit();

    if (!form.state.isValid || serverErrors?.hasAny() === true) {
      focusFirstInvalidField(element.current);
    }
  };

  const withErrors =
    serverErrors === undefined ? (
      children
    ) : (
      <ServerErrorContext value={serverErrors}>{children}</ServerErrorContext>
    );

  const body =
    uncommittedInputs === undefined ? (
      withErrors
    ) : (
      <UncommittedInputContext value={uncommittedInputs}>
        {withErrors}
      </UncommittedInputContext>
    );

  return (
    <Form
      id={id}
      isPending={isPending || isSubmitting}
      onSubmit={() => {
        void submit();
      }}
      ref={element}
    >
      {body}
    </Form>
  );
};
