import { act, cleanup, renderHook, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";
import type { ReactNode } from "react";

import { useShowToast } from "@analemma/ui/primitives/overlays/toast/hooks/use-show-toast";
import { ToastProvider } from "@analemma/ui/primitives/overlays/toast/toast";

type WrapperProps = {
  /** 描く部品。 */
  children: ReactNode;
};

const withToast = ({ children }: WrapperProps): ReactNode => (
  <ToastProvider closeLabel="閉じる">{children}</ToastProvider>
);

afterEach(cleanup);

describe("useShowToast", () => {
  test("ToastProvider の中では、渡した知らせを Toast に出す関数を返す", () => {
    const { result } = renderHook(useShowToast, { wrapper: withToast });

    act(() => {
      result.current({ tone: "success", message: "保存しました。" });
    });

    expect(screen.getByRole("alert").textContent).toBe("保存しました。");
  });

  test("ToastProvider の外で呼ぶと、ToastProvider の中で呼ぶように伝えて throw する", () => {
    expect(() => renderHook(useShowToast)).toThrow(
      "useShowToast は ToastProvider の中で呼んでください。",
    );
  });
});
