import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import { useTagPin } from "@/features/tags/hooks/use-tag-pin";
import type { FakeReply } from "@/testing/create-fake-api";
import { createTestApp } from "@/testing/create-test-app";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { failedReply } from "@/testing/fake-routes/fake-replies";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

test("送信中は pending と isUpdating を持ち、完了すると解除する", async () => {
  const mountain = { id: crypto.randomUUID(), name: "山" };
  const server = createImageRoutes({ tags: [mountain] });
  const held = Promise.withResolvers<FakeReply<"admin/tags/pin">>();

  const parts = createTestApp({
    path: "/tags",
    routes: {
      ...server.routes,
      "admin/tags/pin": () => held.promise,
    },
  });

  await parts.router.load();

  const { result } = renderHook(() => useTagPin(), {
    wrapper: withAppProviders(parts),
  });

  act(() => {
    result.current.pin(mountain.id);
  });

  expect(result.current.pending).toEqual({ kind: "pin", id: mountain.id });
  await waitFor(() => {
    expect(result.current.isUpdating).toBe(true);
  });

  await act(async () => {
    server.routes["admin/tags/pin"]({ id: mountain.id });
    held.resolve({ output: undefined });
    await held.promise;
  });

  await waitFor(() => {
    expect(result.current.pending).toBeUndefined();
    expect(result.current.isUpdating).toBe(false);
  });
});

test("並べ替えや固定が失敗したら pending を戻して知らせる", async () => {
  const mountain = { id: crypto.randomUUID(), name: "山" };
  const server = createImageRoutes({ tags: [mountain] });

  const parts = createTestApp({
    path: "/tags",
    routes: {
      ...server.routes,
      "admin/tags/pin": failedReply,
    },
  });

  await parts.router.load();

  const { result } = renderHook(() => useTagPin(), {
    wrapper: withAppProviders(parts),
  });

  act(() => {
    result.current.pin(mountain.id);
  });

  await waitFor(() => {
    expect(result.current.pending).toBeUndefined();
    expect(result.current.isUpdating).toBe(false);
  });
});
