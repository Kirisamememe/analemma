import { createContext } from "react";

import type { UncommittedInputHandle } from "@analemma/ui/primitives/form-fields";

/** フォームの中の入力に、確定前の入力があるかを尋ねる store。 */
export type UncommittedInputStore = {
  /** 確定前の入力がある欄が1つでもあるかを返す。 */
  readonly hasAny: () => boolean;
  /** 欄に確定前の入力があるかを返す。 */
  readonly has: (name: string) => boolean;
  /** 確定前の入力の有無が変わりうるときの知らせを購読する。 */
  readonly subscribe: (listener: () => void) => () => void;
  /** 欄の入力を登録し、外す関数を返す。 */
  readonly register: (
    name: string,
    input: UncommittedInputHandle,
  ) => () => void;
};

export const UncommittedInputContext = createContext<
  UncommittedInputStore | undefined
>(undefined);
