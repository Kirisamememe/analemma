import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import { kindDefinition } from "@analemma/contract";

import { useKind } from "../use-kind";

import { createTestApp } from "@/testing/create-test-app";
import { withAppProviders } from "@/testing/hook-wrappers";
import { kind } from "@/testing/page-module-samples";

afterEach(cleanup);

const setUp = async (found: boolean) => {
  const app = createTestApp({
    path: "/",
    routes: {
      "admin/kinds/get": () =>
        found ? { output: kind } : { error: "NOT_FOUND" },
    },
  });

  await app.router.load();

  return app;
};

test("名前が無い間は、種類の定義を読まない", async () => {
  const app = await setUp(true);

  const { result } = renderHook(() => useKind(undefined), {
    wrapper: withAppProviders(app),
  });

  expect(result.current._tag).toBe("Loading");
  expect(app.calls).not.toContain("admin/kinds/get");
});

test("名前の種類の定義を読んで返し、種類が無ければ NotFound を返す", async () => {
  const found = await setUp(true);

  const loaded = renderHook(() => useKind(kind.name), {
    wrapper: withAppProviders(found),
  });

  await waitFor(() => {
    expect(loaded.result.current).toEqual({ _tag: "Loaded", kind });
  });
  cleanup();

  const missing = await setUp(false);

  const gone = renderHook(() => useKind(kind.name), {
    wrapper: withAppProviders(missing),
  });

  await waitFor(() => {
    expect(gone.result.current).toEqual({ _tag: "NotFound" });
  });
});

const makeSelectKind = (...values: string[]) => ({
  ...kind,
  ...kindDefinition.parse({
    ...kind,
    fields: [
      {
        type: "select",
        key: "style",
        label: "表示",
        options: values.map((value) => ({ value, label: value })),
      },
    ],
  }),
});

test("保存済みの中身を編集できない定義が届いたら Failed にせず Incompatible を返し、retry で取り直せる", async () => {
  let current = makeSelectKind("old");

  const app = createTestApp({
    path: "/",
    routes: {
      "admin/kinds/get": () => ({ output: current }),
    },
  });

  await app.router.load();

  const { result } = renderHook(() => useKind(kind.name, { style: "new" }), {
    wrapper: withAppProviders(app),
  });

  await waitFor(() => {
    expect(result.current).toMatchObject({
      _tag: "Incompatible",
      kind: current,
      isRetrying: false,
    });
  });
  expect(app.calls.filter((path) => path === "admin/kinds/get")).toHaveLength(
    1,
  );

  current = makeSelectKind("old", "new");
  act(() => {
    if (result.current._tag === "Incompatible") result.current.retry();
  });

  await waitFor(() => {
    expect(result.current).toEqual({ _tag: "Loaded", kind: current });
  });
  expect(app.calls.filter((path) => path === "admin/kinds/get")).toHaveLength(
    2,
  );
});
