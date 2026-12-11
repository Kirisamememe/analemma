import { useSyncExternalStore } from "react";

import type {
  SaveStatus,
  SaveStatusStore,
} from "@/features/articles/saving/save-status";

/** 保存の状態を読み、変わったときだけ再レンダリングする。 */
export const useSaveStatus = (store: SaveStatusStore): SaveStatus =>
  useSyncExternalStore(store.subscribe, store.get);
