import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, spyOn, test } from "bun:test";

import { useCopyText } from "@/components/clipboard/hooks/use-copy-text";

afterEach(cleanup);

describe("useCopyText", () => {
  test("クリップボードへの書き込みが失敗しても、別の文字列でコピーし直せる", async () => {
    using write = spyOn(navigator.clipboard, "writeText")
      .mockRejectedValueOnce(new DOMException("denied", "NotAllowedError"))
      .mockResolvedValue(undefined);

    const { result } = renderHook(() => useCopyText());

    await act(() => result.current.copy("最初の値"));
    expect(result.current.result).toBe("Failed");

    await act(() => result.current.copy("新しい値"));
    expect(write.mock.calls).toEqual([["最初の値"], ["新しい値"]]);
    expect(result.current.result).toBe("Copied");
  });

  test("書く関数がその場で throw しても、失敗として返す", async () => {
    using write = spyOn(navigator.clipboard, "writeText").mockImplementation(
      () => {
        throw new TypeError("clipboard が無い");
      },
    );

    const { result } = renderHook(() => useCopyText());

    await act(() => result.current.copy("値"));
    expect(write).toHaveBeenCalledTimes(1);
    expect(result.current.result).toBe("Failed");
  });
});
