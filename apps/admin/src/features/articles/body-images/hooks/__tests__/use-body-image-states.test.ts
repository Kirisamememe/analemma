import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import { useBodyImageStates } from "../use-body-image-states";

import { createTestApp } from "@/testing/create-test-app";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

test("読み込み中のプレースホルダー画像を、画像のファイルと同じ大きさで返す", async () => {
  const { result } = renderHook(() => useBodyImageStates(), {
    wrapper: withAppProviders(createTestApp({ path: "/", routes: {} })),
  });

  const { width, height } = result.current.loading;

  const file = Bun.file(
    new URL("../../../../../../pictures/loading.svg", import.meta.url),
  );

  expect(await file.text()).toContain(
    `width="${String(width)}" height="${String(height)}"`,
  );
});
