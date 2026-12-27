import type { ApiClient } from "@/api/api-types";

const leavingSaves = new WeakMap<ApiClient, Set<Promise<void>>>();

/** 編集の画面を閉じた後も続く保存を、終わるまで覚えておく。 */
export const trackLeavingSave = async (
  api: ApiClient,
  saving: Promise<void>,
): Promise<void> => {
  const saves = leavingSaves.get(api) ?? new Set<Promise<void>>();

  leavingSaves.set(api, saves.add(saving));

  try {
    await saving;
  } finally {
    saves.delete(saving);
  }
};

/** 閉じた編集の画面の保存が、すべて終わるまで待つ。 */
export const waitForLeavingSaves = async (api: ApiClient): Promise<void> => {
  const saves = leavingSaves.get(api);

  if (saves !== undefined) await Promise.allSettled(saves);
};
