import {
  act,
  cleanup,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, spyOn, test } from "bun:test";

import * as collections from "@analemma/ui/primitives/collections";

import { useTagPin } from "@/features/tags/hooks/use-tag-pin";
import { tagsQueryKey } from "@/queries/tags-query";
import type { FakeReply } from "@/testing/create-fake-api";
import { createTestApp } from "@/testing/create-test-app";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { failedReply } from "@/testing/fake-routes/fake-replies";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

test("送信中は pending と isUpdating を持ち、二重送信を止めて完了後にキャッシュを取り直す", async () => {
  const mountain = { id: crypto.randomUUID(), name: "山" };
  const sea = { id: crypto.randomUUID(), name: "海" };
  const server = createImageRoutes({ tags: [mountain, sea] });
  const held = Promise.withResolvers<FakeReply<"admin/tags/pin">>();
  let pinCalls = 0;

  const parts = createTestApp({
    path: "/tags",
    routes: {
      ...server.routes,
      "admin/tags/pin": () => {
        pinCalls += 1;

        return held.promise;
      },
    },
  });

  using invalidate = spyOn(parts.queryClient, "invalidateQueries");
  await parts.router.load();

  const { result } = renderHook(() => useTagPin(), {
    wrapper: withAppProviders(parts),
  });

  const initialPin = result.current.pin;
  const initialUnpin = result.current.unpin;
  const initialReorder = result.current.reorder;

  act(() => {
    result.current.pin(mountain.id);
    result.current.pin(sea.id);
  });

  expect(result.current.pending).toEqual({ kind: "pin", id: mountain.id });
  await waitFor(() => {
    expect(result.current.isUpdating).toBe(true);
  });
  expect(result.current.pin).toBe(initialPin);
  expect(result.current.unpin).toBe(initialUnpin);
  expect(result.current.reorder).toBe(initialReorder);
  expect(pinCalls).toBe(1);

  await act(async () => {
    server.routes["admin/tags/pin"]({ id: mountain.id });
    held.resolve({ output: undefined });
    await held.promise;
  });

  await waitFor(() => {
    expect(result.current.pending).toBeUndefined();
    expect(result.current.isUpdating).toBe(false);
  });
  expect(result.current.pin).toBe(initialPin);
  expect(result.current.unpin).toBe(initialUnpin);
  expect(result.current.reorder).toBe(initialReorder);
  expect(
    invalidate.mock.calls.some(
      ([filter]) =>
        JSON.stringify(filter?.queryKey) === JSON.stringify(tagsQueryKey()),
    ),
  ).toBe(true);
});

test("startViewTransition の update が送信完了より遅れて走っても pending を残さない", async () => {
  const mountain = { id: crypto.randomUUID(), name: "山" };
  const server = createImageRoutes({ tags: [mountain] });
  const deferred: (() => void)[] = [];

  using transition = spyOn(collections, "useListTransition").mockReturnValue(
    (update) => {
      deferred.push(update);
    },
  );

  const parts = createTestApp({ path: "/tags", routes: server.routes });
  await parts.router.load();

  const { result } = renderHook(() => useTagPin(), {
    wrapper: withAppProviders(parts),
  });

  act(() => {
    result.current.pin(mountain.id);
  });

  await waitFor(() => {
    expect(result.current.isUpdating).toBe(false);
  });
  expect(transition).toHaveBeenCalled();
  expect(deferred).toHaveLength(1);

  act(() => {
    for (const update of deferred) update();
  });

  expect(result.current.pending).toBeUndefined();
});

test("固定と並べ替えの失敗では pending を戻して Toast で知らせ、再送すると前の失敗 Toast を閉じる", async () => {
  const mountain = { id: crypto.randomUUID(), name: "山" };
  const sea = { id: crypto.randomUUID(), name: "海" };

  const server = createImageRoutes({
    tags: [mountain, sea],
    pinned: [mountain.id, sea.id],
  });

  let pinReply: FakeReply<"admin/tags/pin"> = { error: "NOT_FOUND" };
  let reorderReply: FakeReply<"admin/tags/reorderPinned"> = {
    error: "ORDER_MISMATCH",
  };

  const parts = createTestApp({
    path: "/tags",
    routes: {
      ...server.routes,
      "admin/tags/pin": () => pinReply,
      "admin/tags/reorderPinned": () => reorderReply,
    },
  });

  await parts.router.load();

  const { result } = renderHook(() => useTagPin(), {
    wrapper: withAppProviders(parts),
  });

  act(() => {
    result.current.pin(mountain.id);
  });
  expect(await screen.findByText("このタグはもうありません。")).toBeDefined();
  expect(result.current.pending).toBeUndefined();

  pinReply = failedReply();
  act(() => {
    result.current.pin(mountain.id);
  });
  expect(
    await screen.findByText(
      "タグの固定状態を変えられませんでした。もう一度試してください。",
    ),
  ).toBeDefined();
  expect(screen.queryByText("このタグはもうありません。")).toBeNull();

  act(() => {
    result.current.reorder([sea.id, mountain.id]);
  });
  expect(
    await screen.findByText(
      "固定タグがほかで変わったため、最新の一覧を読み込み直しました。",
    ),
  ).toBeDefined();
  expect(
    screen.queryByText(
      "タグの固定状態を変えられませんでした。もう一度試してください。",
    ),
  ).toBeNull();

  reorderReply = failedReply();
  act(() => {
    result.current.reorder([sea.id, mountain.id]);
  });
  expect(
    await screen.findByText(
      "固定タグの並びを保存できませんでした。もう一度試してください。",
    ),
  ).toBeDefined();
  expect(result.current.pending).toBeUndefined();
});

test("固定と解除の成否だけを callback で知らせ、並べ替えでは呼ばない", async () => {
  const mountain = { id: crypto.randomUUID(), name: "山" };
  const sea = { id: crypto.randomUUID(), name: "海" };
  const server = createImageRoutes({ tags: [mountain, sea], pinned: [sea.id] });
  let failPin = false;
  let failUnpin = false;
  const events: string[] = [];

  const parts = createTestApp({
    path: "/tags",
    routes: {
      ...server.routes,
      "admin/tags/pin": (input) =>
        failPin ? failedReply() : server.routes["admin/tags/pin"](input),
      "admin/tags/unpin": (input) =>
        failUnpin ? failedReply() : server.routes["admin/tags/unpin"](input),
    },
  });

  await parts.router.load();

  const { result } = renderHook(
    () =>
      useTagPin({
        onToggleSucceeded: (kind, id) => {
          events.push(`ok:${kind}:${id}`);
        },
        onToggleFailed: (kind, id) => {
          events.push(`ng:${kind}:${id}`);
        },
      }),
    { wrapper: withAppProviders(parts) },
  );

  act(() => {
    result.current.pin(mountain.id);
  });
  await waitFor(() => {
    expect(events).toEqual([`ok:pin:${mountain.id}`]);
  });

  act(() => {
    result.current.reorder([mountain.id, sea.id]);
  });
  await waitFor(() => {
    expect(result.current.isUpdating).toBe(false);
  });
  expect(events).toEqual([`ok:pin:${mountain.id}`]);

  act(() => {
    result.current.unpin(mountain.id);
  });
  await waitFor(() => {
    expect(events).toEqual([
      `ok:pin:${mountain.id}`,
      `ok:unpin:${mountain.id}`,
    ]);
  });

  failPin = true;
  act(() => {
    result.current.pin(mountain.id);
  });
  await waitFor(() => {
    expect(events).toEqual([
      `ok:pin:${mountain.id}`,
      `ok:unpin:${mountain.id}`,
      `ng:pin:${mountain.id}`,
    ]);
  });

  failUnpin = true;
  act(() => {
    result.current.unpin(sea.id);
  });
  await waitFor(() => {
    expect(events).toEqual([
      `ok:pin:${mountain.id}`,
      `ok:unpin:${mountain.id}`,
      `ng:pin:${mountain.id}`,
      `ng:unpin:${sea.id}`,
    ]);
  });
});
