import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import { useBodyImages } from "../use-body-images";

import type { BodyImageStates } from "@/features/articles/body-images/logic/body-image";
import { createTestApp } from "@/testing/create-test-app";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

const picture = (src: string) => ({ src, width: 3, height: 2, alt: src });

const STATES: BodyImageStates = {
  missing: picture("missing"),
  loading: picture("loading"),
  converting: picture("converting"),
  failed: picture("failed"),
};

test("画像の ID の形のものだけをまとめて読み、書いた ID で引ける一覧にする", async () => {
  const library = createImageRoutes([
    {
      alt: "雪道",
      deliveryImages: [{ width: 640, height: 320, url: "/media/a.avif" }],
    },
  ]);

  const id = library.images()[0]?.id ?? "";
  const app = createTestApp({ path: "/", routes: library.routes });

  await app.router.load();

  const { result } = renderHook(
    () => useBodyImages([id, "foo"], { states: STATES }),
    {
      wrapper: withAppProviders(app),
    },
  );

  expect([...result.current.images]).toEqual([
    [id, STATES.loading],
    ["foo", STATES.missing],
  ]);

  await waitFor(() => {
    expect([...result.current.images]).toEqual([
      [id, { src: "/media/a.avif", width: 640, height: 320, alt: "雪道" }],
      ["foo", STATES.missing],
    ]);
  });
  expect(result.current.query._tag).toBe("Loaded");
});

test("画像の無い本文では、何も読まない", async () => {
  const app = createTestApp({ path: "/", routes: {} });

  await app.router.load();

  const { result } = renderHook(
    () => useBodyImages(["foo"], { states: STATES }),
    {
      wrapper: withAppProviders(app),
    },
  );

  expect([...result.current.images]).toEqual([["foo", STATES.missing]]);
  expect(app.calls).not.toContain("admin/images/getMany");
});

test("変換中の画像は、変換を終えるまで取り直し、終えたら本物の画像に替える", async () => {
  const library = createImageRoutes([{ alt: "雪道", status: "processing" }]);
  const id = library.images()[0]?.id ?? "";
  const getMany = library.routes["admin/images/getMany"];
  const converted = { value: false };

  const app = createTestApp({
    path: "/",
    routes: {
      ...library.routes,
      "admin/images/getMany": (input) => {
        const reply = getMany(input);

        if (!converted.value || !("output" in reply)) return reply;

        return {
          output: {
            images: reply.output.images.map((image) =>
              Object.assign(structuredClone(image), {
                status: "published" as const,
                deliveryImages: [
                  { width: 640, height: 320, url: "/media/a.avif" },
                ],
              }),
            ),
          },
        };
      },
    },
  });

  await app.router.load();

  const { result, unmount } = renderHook(
    () => useBodyImages([id], { states: STATES, pollMs: 20 }),
    { wrapper: withAppProviders(app) },
  );

  await waitFor(() => {
    expect(result.current.images.get(id)).toEqual(STATES.converting);
  });

  converted.value = true;

  await waitFor(() => {
    expect(result.current.images.get(id)).toEqual({
      src: "/media/a.avif",
      width: 640,
      height: 320,
      alt: "雪道",
    });
  });

  const calls = (): number =>
    app.calls.filter((path) => path === "admin/images/getMany").length;

  const settled = calls();

  await new Promise((resolve) => {
    setTimeout(resolve, 80);
  });
  expect(calls()).toBe(settled);
  unmount();
});
