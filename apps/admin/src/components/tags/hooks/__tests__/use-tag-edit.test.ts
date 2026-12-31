import {
  act,
  cleanup,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, mock, test } from "bun:test";

import { useTagEdit } from "../use-tag-edit";

import type { AttachedTag } from "@/queries/tags-query";
import { createTestApp } from "@/testing/create-test-app";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

const SEA = { id: "019c0000-0000-7000-8000-0000000000a1", name: "海" };

/** 「海」のタグがある server につなぎ、付け外しを記録する `apply` を渡して hook を実行する。 */
const setUp = async (rejection?: "imageTagEditor.gone") => {
  const app = createTestApp({
    path: "/",
    routes: createImageRoutes({ tags: [SEA] }).routes,
  });

  await app.router.load();

  const applied: (readonly [AttachedTag["name"], boolean])[] = [];
  const refresh = mock(() => Promise.resolve());

  const { result } = renderHook(
    () =>
      useTagEdit({
        key: ["test", "tags"],
        target: "test",
        apply: (tag, assigned) => {
          applied.push([tag.name, assigned]);

          return Promise.resolve(rejection);
        },
        refresh,
      }),
    { wrapper: withAppProviders(app) },
  );

  return { result, applied, refresh };
};

test("タグを付け外しし、終わったら取得結果を取り直させる", async () => {
  const { result, applied, refresh } = await setUp();

  act(() => {
    result.current.change(SEA, false);
  });

  await waitFor(() => {
    expect(refresh).toHaveBeenCalledTimes(1);
  });
  expect(applied).toEqual([["海", false]]);
});

test("新しい名前のタグを作って付け、付けたことを知らせる", async () => {
  const { result, applied } = await setUp();
  const assigned = mock(() => undefined);

  act(() => {
    result.current.create("山", assigned);
  });

  await waitFor(() => {
    expect(assigned).toHaveBeenCalledTimes(1);
  });
  expect(applied).toEqual([["山", true]]);
});

test("同じ名前のタグがあれば、付けずに、候補から選ぶよう知らせる", async () => {
  const { result, applied } = await setUp();
  const assigned = mock(() => undefined);

  act(() => {
    result.current.create("海", assigned);
  });

  await screen.findByText(
    "同じ名前のタグがすでにあります。候補から選んでください。",
  );
  expect(applied).toEqual([]);
  expect(assigned).not.toHaveBeenCalled();
});

test("付け外しを断られたら、apply が返した文言で知らせ、次の操作で知らせを閉じる", async () => {
  const { result } = await setUp("imageTagEditor.gone");

  act(() => {
    result.current.change(SEA, true);
  });

  await screen.findByText("画像またはタグが見つかりません");

  act(() => {
    result.current.dismiss();
  });

  await waitFor(() => {
    expect(screen.queryByText("画像またはタグが見つかりません")).toBeNull();
  });
});
