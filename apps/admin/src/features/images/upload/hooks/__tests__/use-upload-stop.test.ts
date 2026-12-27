import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, mock, test } from "bun:test";

import { useUploadStop } from "../use-upload-stop";

afterEach(cleanup);

test("画面にいる間は、待つ時間が過ぎたら1回だけ送り直す", async () => {
  const send = mock(() => undefined);

  const { result } = renderHook(useUploadStop, { reactStrictMode: true });

  expect(result.current.isActive()).toBe(true);

  result.current.wait(5, send);
  result.current.wait(5, send);
  expect(result.current.isWaiting()).toBe(true);
  await Bun.sleep(20);

  expect(send).toHaveBeenCalledTimes(1);
  expect(result.current.isWaiting()).toBe(false);
});

test("画面を離れたら、送信と待っている timer を止め、新しく待つこともしない", async () => {
  const send = mock(() => undefined);

  const { result, unmount } = renderHook(useUploadStop, {
    reactStrictMode: true,
  });

  result.current.wait(5, send);
  unmount();
  result.current.wait(5, send);
  await Bun.sleep(20);

  expect(result.current.isActive()).toBe(false);
  expect(result.current.isWaiting()).toBe(false);
  expect(send).not.toHaveBeenCalled();
});
