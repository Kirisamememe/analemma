import { useState } from "react";

import {
  changedErrorKeys,
  clearedErrorKeys,
  errorKeysAround,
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

  const remove = (keys: readonly string[]): void => {
    for (const key of keys) {
      errors.delete(key);
    }

    notifyKeys(keys);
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
      remove(clearedErrorKeys(errors, name));
    },
    clearAround: (name) => {
      remove(errorKeysAround(errors, name));
    },
    clearAll: () => {
      remove([...errors.keys()]);
    },
  };
};

/** フォームの欄ごとに、server が返したエラーを購読・更新する store を作る。 */
export const useServerErrorStore = (): ServerErrorStore => {
  const [store] = useState(createStore);

  return store;
};
