import { useContext } from "react";

import {
  ToastContext,
  type ToastController,
} from "@analemma/ui/primitives/overlays/toast/toast-context";

/** Toast の表示とクローズを行う操作を返す hook。 */
export const useToast = (): ToastController => {
  const toast = useContext(ToastContext);

  if (toast === undefined) {
    throw new Error("useToast は ToastProvider の中で呼んでください。");
  }

  return toast;
};
