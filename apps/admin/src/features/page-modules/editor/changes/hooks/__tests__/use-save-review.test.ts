import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import { useSaveReview } from "../use-save-review";

afterEach(cleanup);

const values = { slug: "about", title: "紹介", content: {}, items: {} };
const reviewed = { saved: values, current: values, changes: [] };

const setup = () => {
  const { result } = renderHook(() => useSaveReview());

  return result.current;
};

const isSettled = (promise: Promise<unknown>): Promise<boolean> =>
  Promise.race([
    promise.then(() => true),
    new Promise<boolean>((resolve) => {
      setTimeout(resolve, 5, false);
    }),
  ]);

test("保存を選ぶと、送っている状態に替えて、すぐに答えを返す", async () => {
  const review = setup();
  const asked = review.ask(reviewed);

  expect(review.isAsking()).toBe(true);
  review.answer(true);
  expect(await asked).toBe(true);
  expect(review.getState()._tag).toBe("Sending");
});

test("やめると閉じ、Dialog が消えてから答えを返す", async () => {
  const review = setup();
  const asked = review.ask(reviewed);

  review.answer(false);
  expect(await isSettled(asked)).toBe(false);
  expect(review.getState()._tag).toBe("Closed");

  review.closed();
  expect(await asked).toBe(false);
});

test("Dialog がもう消えていれば、待たずに閉じる", async () => {
  const review = setup();

  review.closed();
  expect(await isSettled(review.close())).toBe(true);
});

test("閉じた後に遅れて届いた答えは、次の確認に影響しない", async () => {
  const review = setup();
  const first = review.ask(reviewed);

  review.answer(false);
  review.closed();
  await first;
  review.answer(true);

  const second = review.ask(reviewed);

  expect(await isSettled(second)).toBe(false);
  expect(review.isAsking()).toBe(true);
});
