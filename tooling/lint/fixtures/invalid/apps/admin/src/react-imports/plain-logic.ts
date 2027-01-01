import { startTransition } from "react";

/** state の更新を、transition として実行する。 */
export const deferUpdate = (update: () => void): void => {
  startTransition(update);
};
