import { createContext } from "react";

import type { ServerErrors } from "../logic/server-errors";

/** フォームの欄ごとに、server が返したエラーを購読・更新する store。 */
export type ServerErrorStore = {
  /** 誤りの付いた場所が1つでもあるかを返す。 */
  readonly hasAny: () => boolean;
  /** 指定した場所のエラーメッセージを返す。 */
  readonly get: (name: string) => string | undefined;
  /** 指定した場所の変化を購読する。 */
  readonly subscribe: (name: string, listener: () => void) => () => void;
  /** server が返したエラーを一括で反映する。 */
  readonly replace: (next: ServerErrors) => void;
  /** 指定した欄と、その欄を含む親の誤りを消す。 */
  readonly clearFor: (name: string) => void;
  /** 指定した場所と、その中と、それを含む親の誤りを消す。 */
  readonly clearAround: (name: string) => void;
  /** すべての誤りを消す。 */
  readonly clearAll: () => void;
};

/** フォームの欄へ、server が返したエラーの store を渡す context。 */
export const ServerErrorContext = createContext<ServerErrorStore | undefined>(
  undefined,
);
