import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import { useBodyImageStates } from "../use-body-image-states";

import { createTestApp } from "@/testing/create-test-app";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

test("状態ごとに違う絵を、状態を伝える alt と、絵のファイルと同じ大きさで返す", async () => {
  const { result } = renderHook(() => useBodyImageStates(), {
    wrapper: withAppProviders(createTestApp({ path: "/", routes: {} })),
  });

  const { missing, loading, converting, failed } = result.current;
  const states = [missing, loading, converting, failed];

  expect(states.map(({ alt }) => alt)).toEqual([
    "画像がありません",
    "画像を読み込んでいます",
    "画像を変換しています",
    "画像を変換できませんでした",
  ]);
  expect(new Set(states.map(({ src }) => src)).size).toBe(4);

  for (const name of ["loading", "converting", "failed"] as const) {
    const { width, height } = result.current[name];

    const file = Bun.file(
      new URL(`../../../../../../pictures/${name}.svg`, import.meta.url),
    );

    expect(await file.text()).toContain(
      `width="${String(width)}" height="${String(height)}"`,
    );
  }
});
