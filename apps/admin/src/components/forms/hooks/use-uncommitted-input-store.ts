import { useState } from "react";

import type { UncommittedInputStore } from "./uncommitted-input-context";

const createStore = (): UncommittedInputStore => {
  const active = new Set<string>();

  return {
    hasAny: () => active.size > 0,
    has: (name) => active.has(name),
    set: (name, uncommitted) => {
      if (uncommitted) active.add(name);
      else active.delete(name);
    },
  };
};

/** フォーム内の未確定入力の有無を追跡する store を作る。 */
export const useUncommittedInputStore = (): UncommittedInputStore => {
  const [store] = useState(createStore);

  return store;
};
