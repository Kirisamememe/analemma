import { describe, expect, test } from "bun:test";

import { statusAfterNavigation } from "../blocking-status";

const onClose = () => undefined;

describe("statusAfterNavigation", () => {
  test("未表示や進行中や通常の完了は、画面を移ると閉じる", () => {
    expect(statusAfterNavigation(undefined)).toBeUndefined();
    expect(
      statusAfterNavigation({ status: "pending", title: "保存しています" }),
    ).toBeUndefined();
    expect(
      statusAfterNavigation({ status: "success", title: "更新しました。" }),
    ).toBeUndefined();
  });

  test("keepAcrossNextNavigation が true の完了は、1回目の遷移で残り、2回目の遷移で閉じる", () => {
    const afterFirst = statusAfterNavigation({
      status: "success",
      title: "作成しました。",
      keepAcrossNextNavigation: true,
      onClose,
    });

    expect(afterFirst).toEqual({
      status: "success",
      title: "作成しました。",
      onClose,
    });
    expect(statusAfterNavigation(afterFirst)).toBeUndefined();
  });
});
