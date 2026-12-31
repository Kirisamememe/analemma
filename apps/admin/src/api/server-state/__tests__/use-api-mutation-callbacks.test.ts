import { ORPCError } from "@orpc/client";
import { QueryClient } from "@tanstack/react-query";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";

import { useApiMutation } from "@/api/server-state/server-state";
import { withQueryClient } from "@/testing/hook-wrappers";

afterEach(cleanup);

const settle = (finish: () => void) =>
  act(async () => {
    finish();
    await Bun.sleep(20); // 応答が届いた後の処理を待つ
  });

const setUp = () => {
  const response = Promise.withResolvers<string>();
  const events: string[] = [];

  const hook = renderHook(
    ({ id }: { id: string }) =>
      useApiMutation({ key: ["image", id], send: () => response.promise }),
    {
      initialProps: { id: "1" },
      wrapper: withQueryClient(new QueryClient()),
    },
  );

  act(() => {
    hook.result.current.mutate(undefined, {
      onSuccess: (data) => {
        events.push(data);
      },
      onError: () => {
        events.push("失敗");
      },
    });
  });

  return { ...hook, response, events };
};

describe("useApiMutation の mutate に渡した関数", () => {
  test("成功した結果を受け取る", async () => {
    const { response, events } = setUp();

    await settle(() => {
      response.resolve("港");
    });

    expect(events).toEqual(["港"]);
  });

  test("想定外の失敗では onError を呼び、セッション切れでは呼ばない", async () => {
    const failed = setUp();
    const signedOut = setUp();

    await settle(() => {
      failed.response.reject(new Error("操作できない"));
    });
    await settle(() => {
      signedOut.response.reject(new ORPCError("UNAUTHORIZED"));
    });

    expect(failed.events).toEqual(["失敗"]);
    expect(signedOut.events).toEqual([]);
  });

  test("送った後に key が変わるか画面を離れたら、渡した関数を呼ばず、送信中の状態も解除する", async () => {
    const moved = setUp();
    const left = setUp();

    moved.rerender({ id: "2" });
    left.unmount();

    expect(moved.result.current.isPending).toBe(false);

    await settle(() => {
      moved.response.resolve("港");
    });
    await settle(() => {
      left.response.reject(new Error("操作できない"));
    });

    expect(moved.events).toEqual([]);
    expect(left.events).toEqual([]);
  });
});
