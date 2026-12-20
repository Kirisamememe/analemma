import { useState } from "react";

import type { UncommittedInputStore } from "./uncommitted-input-context";

const createStore = (): UncommittedInputStore => {
  const active = new Set<string>();
  const listeners = new Set<() => void>();

  return {
    hasAny: () => active.size > 0,
    has: (name) => active.has(name),
    set: (name, uncommitted) => {
      if (active.has(name) === uncommitted) return;

      const hadAny = active.size > 0;

      if (uncommitted) active.add(name);
      else active.delete(name);

      if (active.size > 0 !== hadAny) {
        for (const listener of listeners) {
          listener();
        }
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

/** フォーム内の未確定入力の有無を追跡する store を作る。 */
export const useUncommittedInputStore = (): UncommittedInputStore => {
  const [store] = useState(createStore);

  return store;
};
