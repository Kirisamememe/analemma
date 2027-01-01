import { useSyncExternalStore } from "react";

import type { ValueStore } from "@/features/articles/value-store";

/** store の値を読み、変わったときだけ再レンダリングする。 */
export const useValueStore = <T>(store: ValueStore<T>): T =>
  useSyncExternalStore(store.subscribe, store.get);
