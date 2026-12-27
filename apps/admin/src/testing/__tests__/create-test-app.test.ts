import { waitFor } from "@testing-library/react";
import { describe, expect, test } from "bun:test";

import { createTestApp } from "@/testing/create-test-app";

describe("createTestApp", () => {
  test("最初に開くパスを履歴に持ち、router が読み込むと procedure の呼び出しを残す", async () => {
    const { history, calls, router } = createTestApp({
      path: "/security",
      routes: {
        "admin/session/get": () => ({ error: "UNAUTHORIZED" }),
      },
    });

    expect(history.location.pathname).toBe("/security");

    await router.load();

    expect(calls).toEqual(["admin/session/get"]);
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/login");
    });
  });

  test("失敗した取得を、待たずに2回までやり直す", async () => {
    const { queryClient } = createTestApp({ path: "/", routes: {} });
    let attempts = 0;

    await queryClient
      .query({
        queryKey: ["failing"],
        queryFn: () => {
          attempts += 1;

          return Promise.reject(new Error("失敗"));
        },
      })
      .catch(() => undefined);

    expect(attempts).toBe(3);
  }, 2000);
});
