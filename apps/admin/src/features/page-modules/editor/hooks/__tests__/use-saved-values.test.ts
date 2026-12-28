import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, mock, test } from "bun:test";

import { useSavedValues } from "../use-saved-values";

afterEach(cleanup);

const INITIAL = { slug: "about", title: "紹介", content: {}, items: {} };

test("開いたときの値から始まり、差し替えると購読中だけ知らせる", () => {
  const { result } = renderHook(() => useSavedValues(INITIAL));
  const saved = result.current;
  const listener = mock<() => void>();
  const stop = saved.subscribe(listener);
  const next = { ...INITIAL, title: "自己紹介" };

  expect(saved.get()).toBe(INITIAL);
  saved.replace(next);
  expect(saved.get()).toBe(next);
  expect(listener).toHaveBeenCalledTimes(1);

  stop();
  saved.replace(INITIAL);
  expect(listener).toHaveBeenCalledTimes(1);
});
