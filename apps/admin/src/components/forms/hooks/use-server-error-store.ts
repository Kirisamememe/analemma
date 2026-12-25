import { useState } from "react";

import {
  changedErrorKeys,
  clearedErrorKeys,
  type ServerErrors,
} from "../logic/server-errors";
import type { ServerErrorStore } from "./server-error-context";

const createStore = (): ServerErrorStore => {
  const errors = new Map<string, string>();
  const listeners = new Map<string, Set<() => void>>();

  const notifyKeys = (keys: readonly string[]): void => {
    for (const key of keys) {
      for (const listener of listeners.get(key) ?? []) {
        listener();
      }
    }
  };

  return {
    hasAny: () => errors.size > 0,
    get: (name) => errors.get(name),
    subscribe: (name, listener) => {
      const bucket = listeners.get(name) ?? new Set<() => void>();

      bucket.add(listener);
      listeners.set(name, bucket);

      return () => {
        bucket.delete(listener);

        if (bucket.size === 0) listeners.delete(name);
      };
    },
    replace: (next: ServerErrors) => {
      const changed = changedErrorKeys(errors, next);

      errors.clear();

      for (const [key, message] of Object.entries(next)) {
        errors.set(key, message);
      }

      notifyKeys(changed);
    },
    clearFor: (name) => {
      if (errors.size === 0) return;

      const cleared = clearedErrorKeys(errors, name);

      if (cleared.length === 0) return;

      for (const key of cleared) {
        errors.delete(key);
      }

      notifyKeys(cleared);
    },
    clearAll: () => {
      if (errors.size === 0) return;

      const keys = [...errors.keys()];

      errors.clear();
      notifyKeys(keys);
    },
  };
};

/** フォームの欄ごとに、server が断った誤りを購読・更新する store を作る。 */
export const useServerErrorStore = (): ServerErrorStore => {
  const [store] = useState(createStore);

  return store;
};
