import { type RefCallback, useContext, useMemo } from "react";

import type { UncommittedInputHandle } from "@analemma/ui/primitives/form-fields";

import { UncommittedInputContext } from "./uncommitted-input-context";

/** 欄の入力を、フォームの store に登録する ref を返す。 */
export const useUncommittedInputField = (
  name: string,
): RefCallback<UncommittedInputHandle> | undefined => {
  const store = useContext(UncommittedInputContext);

  return useMemo(
    () =>
      store === undefined
        ? undefined
        : (input: UncommittedInputHandle | null) =>
            input === null ? undefined : store.register(name, input),
    [store, name],
  );
};
