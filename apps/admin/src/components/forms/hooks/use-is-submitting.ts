import { useSelector } from "@tanstack/react-form";

import { useFormContext } from "./use-field-context";

/** フォームを送っている途中か(送信の検証の始めから、`onSubmit` が終わるまで)。 */
export const useIsSubmitting = (): boolean =>
  useSelector(useFormContext().store, (state) => state.isSubmitting);
