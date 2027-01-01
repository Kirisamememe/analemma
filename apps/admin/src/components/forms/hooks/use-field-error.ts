import { useSelector } from "@tanstack/react-form";

import { toFieldErrorMessage } from "../logic/to-field-error-message";
import { useFieldContext } from "./use-field-context";
import { useServerError } from "./use-server-error";

/** 入力欄に表示する、現在のエラーメッセージ。 */
export const useFieldError = (): string | undefined => {
  const field = useFieldContext<unknown>();

  const validationError = useSelector(field.store, (state) =>
    toFieldErrorMessage(state.meta.errors),
  );

  const serverError = useServerError(field.name);

  return validationError ?? serverError;
};
