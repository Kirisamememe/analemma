import { createContext } from "react";

import type { PendingTagChange } from "@/features/tags/logic/apply-tag-change";

/** 固定・解除・並べ替えの送信状態。 */
export type TagPinState = {
  /** 固定・解除・並べ替えを送信中か。 */
  readonly isUpdating: boolean;
  /** 送信中の変更。 */
  readonly pending?: PendingTagChange | undefined;
};

/** 固定・解除ボタンだけに送信状態を届ける context。 */
export const TagPinContext = createContext<TagPinState>({ isUpdating: false });
