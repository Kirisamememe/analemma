import { useSyncExternalStore } from "react";

import type { ValueStore } from "@/features/articles/editor/create-body-mount";

/** 本文のエディタの付け外しの操作が持つ値を読み、変わったときだけ再レンダリングする。 */
export const useValueStore = <T>(store: ValueStore<T>): T =>
  useSyncExternalStore(store.subscribe, store.get);
