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
  let revision = 0;
  const revisionListeners = new Set<() => void>();

  const notifyKeys = (keys: readonly string[]): void => {
    for (const key of keys) {
      for (const listener of listeners.get(key) ?? []) {
        listener();
      }
    }
  };

  return {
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
    getRevision: () => revision,
    subscribeRevision: (listener) => {
      revisionListeners.add(listener);

      return () => {
        revisionListeners.delete(listener);
      };
    },
    replace: (next: ServerErrors) => {
      const changed = changedErrorKeys(errors, next);
      const entries = Object.entries(next);

      errors.clear();

      for (const [key, message] of entries) {
        errors.set(key, message);
      }

      if (entries.length > 0) revision += 1;

      notifyKeys(changed);

      if (entries.length > 0) {
        for (const listener of revisionListeners) {
          listener();
        }
      }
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
