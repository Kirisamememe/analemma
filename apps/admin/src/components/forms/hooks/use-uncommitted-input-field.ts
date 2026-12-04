import { useContext, useMemo } from "react";

import { UncommittedInputContext } from "./uncommitted-input-context";

/** フォームの未確定入力 store へ、指定した欄の状態を報告する関数を返す。 */
export const useUncommittedInputField = (
  name: string,
): ((uncommitted: boolean) => void) | undefined => {
  const store = useContext(UncommittedInputContext);

  return useMemo(
    () =>
      store === undefined
        ? undefined
        : (uncommitted: boolean) => {
            store.set(name, uncommitted);
          },
    [store, name],
  );
};
