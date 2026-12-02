import { createContext } from "react";

/** 固定・解除・並べ替えの送信状態。 */
export type TagPinState = {
  /** 固定・解除・並べ替えを送信中か。 */
  readonly isUpdating: boolean;
  /** 固定または解除を送信中のタグの ID。 */
  readonly pendingTagId?: string | undefined;
};

/** 固定・解除ボタンだけに送信状態を届ける context。 */
export const TagPinContext = createContext<TagPinState>({ isUpdating: false });
