import { useSelector } from "@tanstack/react-form";
import { type ReactNode, useRef } from "react";

import { Form } from "@analemma/ui/primitives/form";
import { focusFirstInvalidField } from "@analemma/ui/primitives/form-fields";

import {
  ServerErrorContext,
  type ServerErrorStore,
} from "./hooks/server-error-context";
import { useFormContext } from "./hooks/use-field-context";
import { ServerErrorFocus } from "./server-error-focus";

/** TanStack Form につないだフォームに渡す値。 */
type BoundFormProps = {
  /** このフォームを送るボタンから参照する ID。 */
  id?: string | undefined;
  /** `onSubmit` の後も続く、送っている操作があるか。 */
  isPending?: boolean | undefined;
  /** server が断った誤りを欄ごとに購読する store。 */
  serverErrors?: ServerErrorStore | undefined;
  /** 入力欄とボタン。 */
  children: ReactNode;
};

/** TanStack Form で入力を確かめて送るフォーム。 */
export const BoundForm = ({
  id,
  isPending = false,
  serverErrors,
  children,
}: BoundFormProps): ReactNode => {
  const form = useFormContext();
  const element = useRef<HTMLFormElement>(null);
  const isSubmitting = useSelector(form.store, (state) => state.isSubmitting);

  const submit = async (): Promise<void> => {
    await form.handleSubmit();

    if (!form.state.isValid) {
      focusFirstInvalidField(element.current);
    }
  };

  const body =
    serverErrors === undefined ? (
      children
    ) : (
      <ServerErrorContext value={serverErrors}>
        {children}
        <ServerErrorFocus container={element} store={serverErrors} />
      </ServerErrorContext>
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
