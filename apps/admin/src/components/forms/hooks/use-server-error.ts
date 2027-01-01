import { useContext, useSyncExternalStore } from "react";

import { ServerErrorContext } from "./server-error-context";

const noop = (): void => undefined;
const emptySnapshot = (): string | undefined => undefined;

/** 指定した場所の、server が返したエラーのメッセージを購読する。 */
export const useServerError = (name: string): string | undefined => {
  const store = useContext(ServerErrorContext);

  return useSyncExternalStore(
    (listener) => store?.subscribe(name, listener) ?? noop,
    () => store?.get(name),
    emptySnapshot,
  );
};
