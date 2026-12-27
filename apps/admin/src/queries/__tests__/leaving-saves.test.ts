import { expect, test } from "bun:test";

import { trackLeavingSave, waitForLeavingSaves } from "../leaving-saves";

import { createFakeApi } from "@/testing/create-fake-api";

const holdSave = () => {
  const gate = Promise.withResolvers<boolean>();

  return {
    ...gate,
    saving: (async () => {
      await gate.promise;
    })(),
  };
};

test("閉じた編集の画面の保存がすべて終わるまで待ち、失敗しても待つのをやめる", async () => {
  const { api } = createFakeApi({});
  const [first, second] = [holdSave(), holdSave()];

  const tracked = Promise.allSettled([
    trackLeavingSave(api, first.saving),
    trackLeavingSave(api, second.saving),
  ]);

  let isReady = false;

  const waiting = (async () => {
    await waitForLeavingSaves(api);
    isReady = true;
  })();

  first.resolve(true);
  await first.saving;
  expect(isReady).toBe(false);

  second.reject(new Error("失敗"));
  await Promise.all([waiting, tracked]);
  expect(isReady).toBe(true);
});

test("ほかの API の保存は待たない", async () => {
  void trackLeavingSave(createFakeApi({}).api, holdSave().saving);
  await waitForLeavingSaves(createFakeApi({}).api);
});
