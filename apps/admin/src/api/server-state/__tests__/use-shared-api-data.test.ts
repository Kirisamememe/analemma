import { renderHook } from "@testing-library/react";
import { expect, test } from "bun:test";

import { useSharedApiData } from "../use-shared-api-data";

test("別の応答で項目が更新されても、変わらなかった項目は前の値を引き継ぐ", () => {
  const first = { title: "湖", tags: ["山"], photos: [{ url: "/lake" }] };

  const { result, rerender } = renderHook(useSharedApiData<typeof first>, {
    initialProps: first,
  });

  rerender(structuredClone(first));
  expect(result.current).toBe(first);
  rerender({ ...structuredClone(first), tags: ["山", "朝"] });
  expect(result.current.tags).toEqual(["山", "朝"]);
  expect(result.current.photos).toBe(first.photos);
});
