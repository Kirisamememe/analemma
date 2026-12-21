import { QueryObserver } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, jest, test } from "bun:test";

import { keepViewData } from "../view-data";

import { createQueryClient } from "@/api/create-query-client";
import { ARTICLES_QUERY_KEY } from "@/queries/article-list-keys";
import { IMAGES_QUERY_KEY, imagesListKey } from "@/queries/images-query";

const MINUTE = 60_000;

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

const settle = async (): Promise<void> => {
  for (let turn = 0; turn < 10; turn += 1) {
    await Promise.resolve();
  }
};

const setUp = () => {
  const queryClient = createQueryClient({ onUnauthorized: () => undefined });
  const viewData = keepViewData(queryClient);
  const loads: string[] = [];

  const visit = async (queryKey: readonly unknown[]) => {
    const close = new QueryObserver(queryClient, {
      queryKey,
      queryFn: () => {
        loads.push(JSON.stringify(queryKey));

        return Promise.resolve({
          pages: ["1ページ目", "2ページ目"],
          pageParams: [undefined, "cursor"],
        });
      },
    }).subscribe(() => undefined);

    await settle();
    close();
    jest.advanceTimersByTime(0);
  };

  return { queryClient, viewData, visit, loads };
};

test("一覧のデータは、画面を離れてから15分までは残し、開くたびに裏で取り直す", async () => {
  const { queryClient, visit, loads } = setUp();
  await visit(ARTICLES_QUERY_KEY);
  jest.advanceTimersByTime(14 * MINUTE);
  expect(queryClient.getQueryData(ARTICLES_QUERY_KEY)).toBeDefined();

  await visit(ARTICLES_QUERY_KEY);
  expect(loads).toHaveLength(2);
  jest.advanceTimersByTime(14 * MINUTE);
  expect(queryClient.getQueryData(ARTICLES_QUERY_KEY)).toBeDefined();
  jest.advanceTimersByTime(MINUTE);
  expect(queryClient.getQueryData(ARTICLES_QUERY_KEY)).toBeUndefined();
});

test("画像のタブにいる間に取得した一覧は取り直さず、入り直したら最初のページだけを残して取り直す", async () => {
  const { queryClient, viewData, visit, loads } = setUp();
  const filtered = imagesListKey({ order: "taken" });
  viewData.enterImages();
  await visit(IMAGES_QUERY_KEY);
  await visit(filtered);
  viewData.enterImages();
  await visit(IMAGES_QUERY_KEY);
  await visit(filtered);
  expect(loads).toHaveLength(2);

  viewData.leaveImages();
  jest.advanceTimersByTime(MINUTE);
  viewData.enterImages();
  expect(queryClient.getQueryData(IMAGES_QUERY_KEY)).toEqual({
    pages: ["1ページ目"],
    pageParams: [undefined],
  });
  await visit(IMAGES_QUERY_KEY);
  await visit(filtered);
  expect(loads).toHaveLength(4);
});
