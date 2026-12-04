import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import { useKinds } from "../use-kinds";

import { createTestApp } from "@/testing/create-test-app";
import { withAppProviders } from "@/testing/hook-wrappers";
import { kind } from "@/testing/page-module-samples";

afterEach(cleanup);

test("種類の一覧を読み込んで返す", async () => {
  const app = createTestApp({
    path: "/",
    routes: {
      "admin/kinds/list": () => ({ output: { kinds: [kind] } }),
    },
  });

  await app.router.load();

  const { result } = renderHook(() => useKinds(), {
    wrapper: withAppProviders(app),
  });

  await waitFor(() => {
    expect(result.current).toEqual({
      _tag: "Loaded",
      data: {
        kinds: [
          {
            name: kind.name,
            label: kind.label,
            createdAt: kind.createdAt,
            updatedAt: kind.updatedAt,
          },
        ],
      },
    });
  });
});
