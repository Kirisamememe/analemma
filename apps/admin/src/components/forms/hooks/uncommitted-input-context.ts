import { createContext } from "react";

/** フォーム内の未確定入力の有無を欄ごとに追跡する store。 */
export type UncommittedInputStore = {
  /** 未確定の入力がある欄が1つでもあるかを返す。 */
  readonly hasAny: () => boolean;
  /** 欄に未確定の入力があるかを返す。 */
  readonly has: (name: string) => boolean;
  /** 欄の未確定入力の状態を設定する。 */
  readonly set: (name: string, uncommitted: boolean) => void;
  /** 未確定入力の有無が変わったときに呼ぶ関数を登録する。 */
  readonly subscribe: (listener: () => void) => () => void;
};

export const UncommittedInputContext = createContext<
  UncommittedInputStore | undefined
>(undefined);
