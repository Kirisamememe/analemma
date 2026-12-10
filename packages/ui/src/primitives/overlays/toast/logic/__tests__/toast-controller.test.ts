import { describe, expect, test } from "bun:test";

import {
  attachToastQueue,
  createToastController,
} from "@analemma/ui/primitives/overlays/toast/logic/toast-controller";

describe("createToastController", () => {
  test("Provider なしでも id による差し替え・close・tone 別の closeAll を処理する", () => {
    const controller = createToastController();

    const queue = attachToastQueue(controller, (apply) => {
      apply();
    });

    controller.show({ tone: "success", message: "保存しました。" });
    controller.show({
      id: "save",
      tone: "danger",
      message: "1回目の失敗。",
    });
    controller.show({
      id: "save",
      tone: "danger",
      message: "2回目の失敗。",
    });

    expect(queue.visibleToasts.map((item) => item.content.message)).toEqual([
      "2回目の失敗。",
      "保存しました。",
    ]);

    controller.closeAll({ tone: "danger" });
    expect(queue.visibleToasts.map((item) => item.content.message)).toEqual([
      "保存しました。",
    ]);

    controller.closeAll();
    expect(queue.visibleToasts).toEqual([]);
  });

  test("createToastController 以外のオブジェクトを attachToastQueue に渡すと throw する", () => {
    const fake = {
      show: () => () => undefined,
      close: () => undefined,
      closeAll: () => undefined,
    };

    expect(() =>
      attachToastQueue(fake, (apply) => {
        apply();
      }),
    ).toThrow(
      "ToastProvider の controller には createToastController の返り値を渡してください。",
    );
  });
});
