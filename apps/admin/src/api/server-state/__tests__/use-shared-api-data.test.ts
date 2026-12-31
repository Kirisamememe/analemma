import { renderHook } from "@testing-library/react";
import { expect, test } from "bun:test";

import { useSharedApiData } from "../use-shared-api-data";

test("別の応答でプロパティが更新されても、変わらなかったプロパティは前の値を引き継ぐ", () => {
  const first = { title: "湖", tags: ["山"], images: [{ url: "/lake" }] };

  const { result, rerender } = renderHook(useSharedApiData<typeof first>, {
    initialProps: first,
  });

  rerender(structuredClone(first));
  expect(result.current).toBe(first);
  rerender({ ...structuredClone(first), tags: ["山", "朝"] });
  expect(result.current.tags).toEqual(["山", "朝"]);
  expect(result.current.images).toBe(first.images);
});
