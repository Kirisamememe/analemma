import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, mock, test } from "bun:test";

import { useServerErrorStore } from "../use-server-error-store";

afterEach(cleanup);

test("変化した場所の購読者にだけ通知し、非空の replace でだけ revision を進める", () => {
  const { result } = renderHook(() => useServerErrorStore());
  const store = result.current;

  const slug = mock(() => undefined);
  const hero = mock(() => undefined);
  const name = mock(() => undefined);
  const other = mock(() => undefined);
  const revisions = mock(() => undefined);

  const unsubscribes = [
    store.subscribe("slug", slug),
    store.subscribe("content.hero", hero),
    store.subscribe("content.hero/name", name),
    store.subscribe("content.other", other),
    store.subscribeRevision(revisions),
  ];

  expect(store.getRevision()).toBe(0);

  act(() => {
    store.replace({
      "content.hero": "親の誤り",
      "content.hero/name": "欄の誤り",
    });
  });

  expect(store.get("content.hero")).toBe("親の誤り");
  expect(store.get("content.hero/name")).toBe("欄の誤り");
  expect(store.get("slug")).toBeUndefined();
  expect(store.getRevision()).toBe(1);
  expect(hero).toHaveBeenCalledTimes(1);
  expect(name).toHaveBeenCalledTimes(1);
  expect(slug).not.toHaveBeenCalled();
  expect(other).not.toHaveBeenCalled();
  expect(revisions).toHaveBeenCalledTimes(1);

  act(() => {
    store.clearFor("content.hero/name");
  });

  expect(store.get("content.hero")).toBeUndefined();
  expect(store.get("content.hero/name")).toBeUndefined();
  expect(store.getRevision()).toBe(1);
  expect(hero).toHaveBeenCalledTimes(2);
  expect(name).toHaveBeenCalledTimes(2);
  expect(other).not.toHaveBeenCalled();
  expect(revisions).toHaveBeenCalledTimes(1);

  act(() => {
    store.replace({});
  });

  expect(store.getRevision()).toBe(1);
  expect(revisions).toHaveBeenCalledTimes(1);

  act(() => {
    store.replace({ slug: "重複" });
  });

  expect(store.get("slug")).toBe("重複");
  expect(store.getRevision()).toBe(2);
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
