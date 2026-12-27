import { useState } from "react";

import type { UncommittedInputHandle } from "@analemma/ui/primitives/form-fields";

import type { UncommittedInputStore } from "./uncommitted-input-context";

const createStore = (): UncommittedInputStore => {
  const inputs = new Map<string, UncommittedInputHandle>();

  return {
    hasAny: () => [...inputs.values()].some((input) => input.isUncommitted()),
    has: (name) => inputs.get(name)?.isUncommitted() === true,
    register: (name, input) => {
      inputs.set(name, input);

      return () => {
        if (inputs.get(name) === input) inputs.delete(name);
      };
    },
  };
};

/** フォームの中の入力に、確定前の入力があるかを尋ねる store を作る。 */
export const useUncommittedInputStore = (): UncommittedInputStore => {
  const [store] = useState(createStore);

  return store;
};
