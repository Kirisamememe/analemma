import type { ReactNode } from "react";

import {
  ServerErrorContext,
  type ServerErrorStore,
} from "./hooks/server-error-context";
import {
  UncommittedInputContext,
  type UncommittedInputStore,
} from "./hooks/uncommitted-input-context";

/** 入力欄の集まりを包む範囲に渡す値。 */
type Props = {
  /** server が返したエラーを、欄ごとに購読できる store。 */
  serverErrors: ServerErrorStore;
  /** 日付・数値の確定前入力の有無を追跡する store。 */
  uncommittedInputs: UncommittedInputStore;
  /** 入力欄。 */
  children: ReactNode;
};

/** 送るボタンを中に持たない入力欄の集まりを、誤りと確定前入力の store につなぐ。 */
export const FieldsScope = ({
  serverErrors,
  uncommittedInputs,
  children,
}: Props): ReactNode => (
  <UncommittedInputContext value={uncommittedInputs}>
    <ServerErrorContext value={serverErrors}>{children}</ServerErrorContext>
  </UncommittedInputContext>
);
