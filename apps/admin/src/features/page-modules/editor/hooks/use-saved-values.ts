import { useState } from "react";

import type { EditorValues } from "../logic/flat-content";

/** 保存した値の store。 */
export type SavedValues = {
  /** 最後に保存した値を返す。 */
  readonly get: () => EditorValues;
  /** 保存した値を差し替える。 */
  readonly replace: (values: EditorValues) => void;
  /** 差し替えを購読する。 */
  readonly subscribe: (listener: () => void) => () => void;
};

const createSavedValues = (initial: EditorValues): SavedValues => {
  const listeners = new Set<() => void>();
  let saved = initial;

  return {
    get: () => saved,
    replace: (values) => {
      saved = values;

      for (const listener of listeners) {
        listener();
      }
    },
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
  };
};

/** 開いたときの値から始まる、保存した値の store を作る。 */
export const useSavedValues = (initial: EditorValues): SavedValues => {
  const [saved] = useState(() => createSavedValues(initial));

  return saved;
};
