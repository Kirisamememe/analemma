import type { ReactNode } from "react";

import {
  ServerErrorContext,
  type ServerErrorStore,
} from "../hooks/server-error-context";

/** 誤りを渡す範囲に渡す値。 */
type Props = {
  /** server が断った誤りを欄ごとに購読する store。 */
  store: ServerErrorStore;
  /** 誤りを出す入力欄。 */
  children: ReactNode;
};

/** 送るボタンを中に持たない入力欄の集まりに、server が断った誤りを渡す。 */
export const ServerErrorScope = ({ store, children }: Props): ReactNode => (
  <ServerErrorContext value={store}>{children}</ServerErrorContext>
);
