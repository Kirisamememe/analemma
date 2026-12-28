import { useState } from "react";

import type { UncommittedInputHandle } from "@analemma/ui/primitives/form-fields";

import type { UncommittedInputStore } from "./uncommitted-input-context";

const createStore = (): UncommittedInputStore => {
  const inputs = new Map<string, UncommittedInputHandle>();
  const listeners = new Set<() => void>();

  const notifyIfUncommitted = (input: UncommittedInputHandle): void => {
    if (!input.isUncommitted()) return;

    for (const listener of listeners) {
      listener();
    }
  };

  return {
    hasAny: () => [...inputs.values()].some((input) => input.isUncommitted()),
    has: (name) => inputs.get(name)?.isUncommitted() === true,
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    register: (name, input) => {
      inputs.set(name, input);
      notifyIfUncommitted(input);

      return () => {
        if (inputs.get(name) !== input) return;

        inputs.delete(name);
        notifyIfUncommitted(input);
      };
    },
  };
};

/** フォームの中の入力に、確定前の入力があるかを尋ねる store を作る。 */
export const useUncommittedInputStore = (): UncommittedInputStore => {
  const [store] = useState(createStore);

  return store;
};
