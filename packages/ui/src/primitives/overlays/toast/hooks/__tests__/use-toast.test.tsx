import { act, cleanup, renderHook, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";
import type { ReactNode } from "react";

import { useToast } from "@analemma/ui/primitives/overlays/toast/hooks/use-toast";
import { createToastController } from "@analemma/ui/primitives/overlays/toast/logic/toast-controller";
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

  test("closeAll に tone を渡すと該当する Toast だけをまとめて閉じ、id の対応も片付く", () => {
    const { result } = renderHook(useToast, { wrapper: withToast });

    act(() => {
      result.current.show({ tone: "success", message: "保存しました。" });
      result.current.show({
        id: "delete",
        tone: "danger",
        message: "削除できませんでした。",
      });
      result.current.show({
        tone: "danger",
        message: "通信に失敗しました。",
      });
    });

    act(() => {
      result.current.closeAll({ tone: "danger" });
    });

    expect(
      screen.getAllByRole("alert").map((toast) => toast.textContent),
    ).toEqual(["保存しました。"]);

    act(() => {
      result.current.show({
        id: "delete",
        tone: "danger",
        message: "もう一度削除できませんでした。",
      });
    });
    expect(
      screen.getAllByRole("alert").map((toast) => toast.textContent),
    ).toEqual(["もう一度削除できませんでした。", "保存しました。"]);

    act(() => {
      result.current.close("delete");
    });
    expect(
      screen.getAllByRole("alert").map((toast) => toast.textContent),
    ).toEqual(["保存しました。"]);
  });

  test("closeAll を引数なしで呼ぶと表示中の Toast をすべて閉じる", () => {
    const { result } = renderHook(useToast, { wrapper: withToast });

    act(() => {
      result.current.show({ tone: "success", message: "保存しました。" });
      result.current.show({
        id: "save",
        tone: "danger",
        message: "保存できませんでした。",
      });
    });

    act(() => {
      result.current.closeAll();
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
    expect(result.current.closeAll).toBe(first.closeAll);
  });

  test("createToastController で作った窓口を外部から渡すと、ツリーの外からも同じ Toast を操作できる", () => {
    const controller = createToastController();

    const wrapper = ({ children }: WrapperProps): ReactNode => (
      <ToastProvider closeLabel="閉じる" controller={controller}>
        {children}
      </ToastProvider>
    );

    const { result } = renderHook(useToast, { wrapper });

    expect(result.current).toBe(controller);

    act(() => {
      result.current.show({ tone: "success", message: "保存しました。" });
      controller.show({
        id: "save",
        tone: "danger",
        message: "保存できませんでした。",
      });
    });

    expect(
      screen.getAllByRole("alert").map((toast) => toast.textContent),
    ).toEqual(["保存できませんでした。", "保存しました。"]);

    act(() => {
      controller.closeAll({ tone: "danger" });
    });

    expect(
      screen.getAllByRole("alert").map((toast) => toast.textContent),
    ).toEqual(["保存しました。"]);
  });

  test("createToastController 以外で作った controller を渡すと throw する", () => {
    const fakeController = {
      show: () => () => undefined,
      close: () => undefined,
      closeAll: () => undefined,
    };

    const wrapper = ({ children }: WrapperProps): ReactNode => (
      <ToastProvider closeLabel="閉じる" controller={fakeController}>
        {children}
      </ToastProvider>
    );

    expect(() => renderHook(useToast, { wrapper })).toThrow(
      "ToastProvider の controller には createToastController の返り値を渡してください。",
    );
  });

  test("ToastProvider の外で呼ぶと、ToastProvider の中で呼ぶように伝えて throw する", () => {
    expect(() => renderHook(useToast)).toThrow(
      "useToast は ToastProvider の中で呼んでください。",
    );
  });
});
