import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, mock, test } from "bun:test";

import { useServerErrorStore } from "../use-server-error-store";

afterEach(cleanup);

test("変化した場所の購読者にだけ通知し、誤りが残っているかを返す", () => {
  const { result } = renderHook(() => useServerErrorStore());
  const store = result.current;

  const slug = mock(() => undefined);
  const hero = mock(() => undefined);
  const name = mock(() => undefined);
  const other = mock(() => undefined);

  const unsubscribes = [
    store.subscribe("slug", slug),
    store.subscribe("content.hero", hero),
    store.subscribe("content.hero/name", name),
    store.subscribe("content.other", other),
  ];

  expect(store.hasAny()).toBe(false);

  act(() => {
    store.replace({
      "content.hero": "親の誤り",
      "content.hero/name": "欄の誤り",
    });
  });

  expect(store.get("content.hero")).toBe("親の誤り");
  expect(store.get("content.hero/name")).toBe("欄の誤り");
  expect(store.get("slug")).toBeUndefined();
  expect(store.hasAny()).toBe(true);
  expect(hero).toHaveBeenCalledTimes(1);
  expect(name).toHaveBeenCalledTimes(1);
  expect(slug).not.toHaveBeenCalled();
  expect(other).not.toHaveBeenCalled();

  act(() => {
    store.clearFor("content.hero/name");
  });

  expect(store.get("content.hero")).toBeUndefined();
  expect(store.get("content.hero/name")).toBeUndefined();
  expect(store.hasAny()).toBe(false);
  expect(hero).toHaveBeenCalledTimes(2);
  expect(name).toHaveBeenCalledTimes(2);
  expect(other).not.toHaveBeenCalled();

  act(() => {
    store.replace({ slug: "重複" });
  });

  expect(store.get("slug")).toBe("重複");
  expect(store.hasAny()).toBe(true);
  expect(slug).toHaveBeenCalledTimes(1);

  act(() => {
    store.clearAll();
  });

  expect(store.get("slug")).toBeUndefined();
  expect(slug).toHaveBeenCalledTimes(2);
  expect(other).not.toHaveBeenCalled();

  for (const unsubscribe of unsubscribes) {
    unsubscribe();
  }
});

test("ある場所の誤りを消すと、その中と親の誤りも消え、同じ階層の別の欄の誤りは残る", () => {
  const { result } = renderHook(() => useServerErrorStore());
  const store = result.current;

  store.replace({
    "content.profile": "親",
    "content.profile/rows": "本人",
    "content.profile/rows/a/name": "中",
    "content.profile/name": "隣",
  });
  store.clearAround("content.profile/rows");

  expect(
    [
      "content.profile",
      "content.profile/rows",
      "content.profile/rows/a/name",
      "content.profile/name",
    ].map((name) => store.get(name)),
  ).toEqual([undefined, undefined, undefined, "隣"]);
});
