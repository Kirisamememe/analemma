import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import { useWatchedImage } from "../use-watched-image";

import { createTestApp } from "@/testing/create-test-app";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

test("変換中の画像の取り直しが失敗し続けても、読む側を再レンダリングせず、変換中の画像を返し続け、通信が戻ったら変換の結果を返す", async () => {
  const server = createImageRoutes([{ title: "港", status: "processing" }]);
  const id = server.images()[0]?.id ?? "";
  let failing = false;
  let failed = 0;

  const app = createTestApp({
    path: "/",
    routes: {
      ...server.routes,
      "admin/images/get": (input) => {
        if (!failing) return server.routes["admin/images/get"](input);

        failed += 1;

        return { error: "INTERNAL_SERVER_ERROR", defined: false };
      },
    },
  });

  await app.router.load();

  let renders = 0;

  const { result } = renderHook(
    () => {
      renders += 1;

      return useWatchedImage(id, 20);
    },
    { wrapper: withAppProviders(app) },
  );

  await waitFor(() => {
    expect(result.current).toMatchObject({
      _tag: "Loaded",
      data: { data: { status: "processing" } },
    });
  });

  const rendered = renders;

  failing = true;
  await waitFor(() => {
    expect(failed).toBeGreaterThanOrEqual(3);
  });
  expect(renders).toBe(rendered);
  expect(result.current).toMatchObject({
    _tag: "Loaded",
    data: { data: { status: "processing" } },
  });

  server.convert(id, { status: "published" });
  failing = false;
  await waitFor(() => {
    expect(result.current).toMatchObject({
      _tag: "Loaded",
      data: { data: { status: "published" } },
    });
  });
});

test("変換中の画像を読んだ直後には取り直さず、間隔を待ってから取り直す", async () => {
  const server = createImageRoutes([{ title: "港", status: "processing" }]);
  const id = server.images()[0]?.id ?? "";
  const app = createTestApp({ path: "/", routes: server.routes });

  await app.router.load();

  const gets = () => app.calls.filter((path) => path === "admin/images/get");

  const { result } = renderHook(() => useWatchedImage(id, 200), {
    wrapper: withAppProviders(app),
  });

  await waitFor(() => {
    expect(result.current._tag).toBe("Loaded");
  });
  await Bun.sleep(50);
  expect(gets()).toHaveLength(1);
  await waitFor(() => {
    expect(gets().length).toBeGreaterThan(1);
  });
});
