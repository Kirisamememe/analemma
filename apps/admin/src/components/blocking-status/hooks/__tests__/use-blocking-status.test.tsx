import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, mock, test } from "bun:test";
import type { ReactNode } from "react";

import {
  BlockingStatusContext,
  type BlockingStatusController,
} from "../blocking-status-context";
import { useBlockingStatus } from "../use-blocking-status";

afterEach(cleanup);

test("Provider が渡した窓口を返し、Provider の外ではエラーを投げる", () => {
  const outside = renderHook(() => useBlockingStatus());

  expect(() => {
    outside.result.current.show({ status: "pending", title: "保存しています" });
  }).toThrow();
  expect(() => {
    outside.result.current.clear();
  }).toThrow();

  const controller: BlockingStatusController = {
    show: mock(() => undefined),
    clear: mock(() => undefined),
    registerFocusTarget: mock(() => () => undefined),
    focusTarget: mock(() => undefined),
  };

  const wrapper = ({ children }: Record<"children", ReactNode>): ReactNode => (
    <BlockingStatusContext value={controller}>{children}</BlockingStatusContext>
  );

  const inside = renderHook(() => useBlockingStatus(), { wrapper });

  expect(inside.result.current).toBe(controller);
});
