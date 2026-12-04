import { createContext } from "react";

import type { ServerErrors } from "../logic/server-errors";

/** フォームの欄ごとに、server が断った誤りを購読・更新する store。 */
export type ServerErrorStore = {
  /** 指定した場所の誤りの知らせを返す。 */
  readonly get: (name: string) => string | undefined;
  /** 指定した場所の変化を購読する。 */
  readonly subscribe: (name: string, listener: () => void) => () => void;
  /** 誤りが新しく設定された回数を返す。 */
  readonly getRevision: () => number;
  /** 誤りが新しく設定された通知を購読する。 */
  readonly subscribeRevision: (listener: () => void) => () => void;
  /** server が返した誤りを一括で反映する。 */
  readonly replace: (next: ServerErrors) => void;
  /** 指定した欄と、その欄を含む親の誤りを消す。 */
  readonly clearFor: (name: string) => void;
  /** すべての誤りを消す。 */
  readonly clearAll: () => void;
};

/** フォームの欄へ server の誤りの store を渡す context。 */
export const ServerErrorContext = createContext<ServerErrorStore | undefined>(
  undefined,
);
