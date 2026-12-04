import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";
import type { ReactNode } from "react";

import { ServerErrorContext } from "../server-error-context";
import { useServerError } from "../use-server-error";
import { useServerErrorStore } from "../use-server-error-store";

afterEach(cleanup);

test("Provider の外では undefined を返し、中では自分の場所が変わったときだけ更新する", () => {
  const outside = renderHook(() => useServerError("slug"));
  expect(outside.result.current).toBeUndefined();

  const storeHook = renderHook(() => useServerErrorStore());
  const store = storeHook.result.current;
  let renders = 0;

  const wrapper = ({ children }: Record<"children", ReactNode>) => (
    <ServerErrorContext value={store}>{children}</ServerErrorContext>
  );

  const inside = renderHook(
    () => {
      renders += 1;

      return useServerError("slug");
    },
    { wrapper },
  );

  expect(inside.result.current).toBeUndefined();
  const initialRenders = renders;

  act(() => {
    store.replace({ title: "別の欄の誤り" });
  });

  expect(renders).toBe(initialRenders);
  expect(inside.result.current).toBeUndefined();

  act(() => {
    store.replace({ slug: "重複" });
  });

  expect(renders).toBe(initialRenders + 1);
  expect(inside.result.current).toBe("重複");
});
