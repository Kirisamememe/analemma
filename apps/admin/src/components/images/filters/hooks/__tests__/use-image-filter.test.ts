import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import { useImageFilter } from "../use-image-filter";

afterEach(cleanup);

const sea = "019b0000-0000-7000-8000-00000000000a";
const sky = "019b0000-0000-7000-8000-00000000000b";

test("絞り込みと並び順を更新でき、解除で並び順を保ったまま先頭のボタンへ focus を移す", () => {
  const button = document.createElement("button");
  document.body.append(button);
  const all = { current: button };

  const { result } = renderHook(() => useImageFilter(all));

  expect(result.current.options).toEqual({});

  const initialChange = result.current.change;
  const initialClear = result.current.clear;

  act(() => {
    result.current.change((current) => ({
      ...current,
      tags: [sky, sea],
      match: "all",
      order: "title",
    }));
  });

  expect(result.current.options).toEqual({
    tags: [sea, sky],
    match: "all",
    order: "title",
  });
  expect(result.current.change).toBe(initialChange);
  expect(result.current.clear).toBe(initialClear);

  act(() => {
    result.current.clear();
  });

  expect(result.current.options).toEqual({ order: "title" });
  expect(document.activeElement).toBe(button);

  const afterClear = result.current.options;

  act(() => {
    result.current.clear();
  });

  expect(result.current.options).toBe(afterClear);
  button.remove();
});
