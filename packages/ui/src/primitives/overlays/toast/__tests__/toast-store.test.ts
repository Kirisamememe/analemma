import { describe, expect, test } from "bun:test";

import {
  createToastStore,
  readToastQueue,
} from "@analemma/ui/primitives/overlays/toast/toast-store";

const runSync = (apply: () => void): void => {
  apply();
};

describe("createToastStore", () => {
  test("Provider なしでも id による差し替え・close・tone 別の closeAll を処理する", () => {
    const store = createToastStore(runSync);
    const queue = readToastQueue(store);

    store.controller.show({ tone: "success", message: "保存しました。" });
    store.controller.show({
      id: "save",
      tone: "danger",
      message: "1回目の失敗。",
    });
    store.controller.show({
      id: "save",
      tone: "danger",
      message: "2回目の失敗。",
    });

    expect(queue.visibleToasts.map((item) => item.content.message)).toEqual([
      "2回目の失敗。",
      "保存しました。",
    ]);

    store.controller.closeAll({ tone: "danger" });
    expect(queue.visibleToasts.map((item) => item.content.message)).toEqual([
      "保存しました。",
    ]);

    store.controller.closeAll();
    expect(queue.visibleToasts).toEqual([]);
  });
});
