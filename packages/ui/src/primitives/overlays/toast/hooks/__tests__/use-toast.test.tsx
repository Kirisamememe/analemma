import { act, cleanup, renderHook, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";
import type { ReactNode } from "react";

import { useToast } from "@analemma/ui/primitives/overlays/toast/hooks/use-toast";
import { ToastProvider } from "@analemma/ui/primitives/overlays/toast/toast";

type WrapperProps = {
  /** 描く部品。 */
  children: ReactNode;
};

const withToast = ({ children }: WrapperProps): ReactNode => (
  <ToastProvider closeLabel="閉じる">{children}</ToastProvider>
);

afterEach(cleanup);

describe("useToast", () => {
  test("ToastProvider の中では、渡した知らせを表示・差し替え・クローズできる操作を返す", () => {
    const { result } = renderHook(useToast, { wrapper: withToast });

    act(() => {
      result.current.show({
        id: "save",
        tone: "danger",
        message: "保存できませんでした。",
      });
    });
    expect(screen.getByRole("alert").textContent).toBe(
      "保存できませんでした。",
    );

    act(() => {
      result.current.show({
        id: "save",
        tone: "success",
        message: "保存しました。",
      });
    });
    expect(
      screen.getAllByRole("alert").map((toast) => toast.textContent),
    ).toEqual(["保存しました。"]);

    act(() => {
      result.current.close("save");
    });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  test("返り値の閉じる関数で閉じた後、同じ id で再度出しても閉じられる", () => {
    const { result } = renderHook(useToast, { wrapper: withToast });
    let closeFirst: (() => void) | undefined;

    act(() => {
      closeFirst = result.current.show({
        id: "retry",
        tone: "danger",
        message: "1回目の失敗。",
      });
    });

    act(() => {
      closeFirst?.();
    });
    expect(screen.queryByRole("alert")).toBeNull();

    act(() => {
      result.current.show({
        id: "retry",
        tone: "danger",
        message: "2回目の失敗。",
      });
    });
    expect(screen.getByRole("alert").textContent).toBe("2回目の失敗。");

    act(() => {
      result.current.close("retry");
    });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  test("同じ id で差し替えた後に古い閉じる関数を呼んでも、新しい Toast と対応付けを残す", () => {
    const { result } = renderHook(useToast, { wrapper: withToast });
    let closeFirst: (() => void) | undefined;

    act(() => {
      closeFirst = result.current.show({
        id: "retry",
        tone: "danger",
        message: "1回目の失敗。",
      });
    });

    act(() => {
      result.current.show({
        id: "retry",
        tone: "danger",
        message: "2回目の失敗。",
      });
    });

    act(() => {
      closeFirst?.();
    });
    expect(screen.getByRole("alert").textContent).toBe("2回目の失敗。");

    act(() => {
      result.current.close("retry");
    });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  test("再レンダリングしても同じ操作の参照を返す", () => {
    const { result, rerender } = renderHook(useToast, { wrapper: withToast });
    const first = result.current;

    rerender();

    expect(result.current).toBe(first);
    expect(result.current.show).toBe(first.show);
    expect(result.current.close).toBe(first.close);
  });

  test("ToastProvider の外で呼ぶと、ToastProvider の中で呼ぶように伝えて throw する", () => {
    expect(() => renderHook(useToast)).toThrow(
      "useToast は ToastProvider の中で呼んでください。",
    );
  });
});
