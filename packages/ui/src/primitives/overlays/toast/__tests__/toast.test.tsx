import {
  act,
  cleanup,
  fireEvent,
  render,
  type RenderResult,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, jest, test } from "bun:test";
import type { ReactNode } from "react";

import { useToast } from "@analemma/ui/primitives/overlays/toast/hooks/use-toast";
import { ToastProvider } from "@analemma/ui/primitives/overlays/toast/toast";

const ToastControls = (): ReactNode => {
  const toast = useToast();

  return (
    <>
      <button
        onClick={() => {
          toast.show({ tone: "success", message: "保存しました。" });
        }}
        type="button"
      >
        保存する
      </button>
      <button
        onClick={() => {
          toast.show({ tone: "danger", message: "保存できませんでした。" });
        }}
        type="button"
      >
        保存に失敗する
      </button>
      <button
        onClick={() => {
          toast.show({
            tone: "success",
            message: "短時間で消えます。",
            duration: 2000,
          });
        }}
        type="button"
      >
        短時間の成功
      </button>
      <button
        onClick={() => {
          toast.show({
            tone: "danger",
            message: "3秒で消える失敗です。",
            duration: 3000,
          });
        }}
        type="button"
      >
        時間付きの失敗
      </button>
      <button
        onClick={() => {
          toast.show({
            tone: "success",
            message: "自動で消えません。",
            duration: null,
          });
        }}
        type="button"
      >
        消えない成功
      </button>
      <button
        onClick={() => {
          toast.show({ id: "A", tone: "danger", message: "A の失敗です。" });
        }}
        type="button"
      >
        A を出す
      </button>
      <button
        onClick={() => {
          toast.show({
            id: "A",
            tone: "success",
            message: "A が完了しました。",
          });
        }}
        type="button"
      >
        A を差し替える
      </button>
      <button
        onClick={() => {
          toast.show({ id: "B", tone: "danger", message: "B の失敗です。" });
        }}
        type="button"
      >
        B を出す
      </button>
      <button
        onClick={() => {
          toast.close("A");
        }}
        type="button"
      >
        A を閉じる
      </button>
    </>
  );
};

const renderToastControls = (): RenderResult =>
  render(
    <ToastProvider closeLabel="閉じる">
      <ToastControls />
    </ToastProvider>,
  );

afterEach(() => {
  cleanup();
  jest.useRealTimers();
});

describe("Toast", () => {
  test("出した文を alert で知らせる", () => {
    renderToastControls();
    fireEvent.click(screen.getByRole("button", { name: "保存する" }));

    expect(screen.getByRole("alert").textContent).toBe("保存しました。");
  });

  test("別の ToastProvider には知らせを出さない", () => {
    const first = renderToastControls();
    renderToastControls();
    fireEvent.click(
      within(first.container).getByRole("button", { name: "保存する" }),
    );

    expect(screen.getAllByRole("alert")).toHaveLength(1);
  });

  test("渡した名前の閉じるボタンで消える", async () => {
    renderToastControls();
    await userEvent.click(
      screen.getByRole("button", { name: "保存に失敗する" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "閉じる" }));

    expect(screen.queryByRole("alert")).toBeNull();
  });

  test("success は既定で5000msで消える", () => {
    jest.useFakeTimers();
    renderToastControls();
    fireEvent.click(screen.getByRole("button", { name: "保存する" }));

    act(() => {
      jest.advanceTimersByTime(4999);
    });
    expect(screen.getByRole("alert").textContent).toBe("保存しました。");

    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  test("danger は既定で時間が経っても残る", () => {
    jest.useFakeTimers();
    renderToastControls();
    fireEvent.click(screen.getByRole("button", { name: "保存に失敗する" }));

    act(() => {
      jest.advanceTimersByTime(60_000);
    });

    expect(screen.getByRole("alert").textContent).toBe(
      "保存できませんでした。",
    );
  });

  test("duration を渡すと success でも danger でも指定時間で消える", () => {
    jest.useFakeTimers();
    renderToastControls();
    fireEvent.click(screen.getByRole("button", { name: "短時間の成功" }));
    fireEvent.click(screen.getByRole("button", { name: "時間付きの失敗" }));

    act(() => {
      jest.advanceTimersByTime(1999);
    });
    expect(screen.getAllByRole("alert")).toHaveLength(2);

    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(
      screen.getAllByRole("alert").map((toast) => toast.textContent),
    ).toEqual(["3秒で消える失敗です。"]);

    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  test("duration に null を渡すと success でも自動で消えない", () => {
    jest.useFakeTimers();
    renderToastControls();
    fireEvent.click(screen.getByRole("button", { name: "消えない成功" }));

    act(() => {
      jest.advanceTimersByTime(60_000);
    });

    expect(screen.getByRole("alert").textContent).toBe("自動で消えません。");
  });

  test("同じ id で出し直すと前の Toast を閉じて新しい Toast に差し替える", () => {
    renderToastControls();
    fireEvent.click(screen.getByRole("button", { name: "A を出す" }));
    fireEvent.click(screen.getByRole("button", { name: "B を出す" }));
    fireEvent.click(screen.getByRole("button", { name: "A を差し替える" }));

    expect(
      screen.getAllByRole("alert").map((toast) => toast.textContent),
    ).toEqual(["A が完了しました。", "B の失敗です。"]);
  });

  test("close に id を渡すと該当する Toast だけを閉じる", () => {
    renderToastControls();
    fireEvent.click(screen.getByRole("button", { name: "A を出す" }));
    fireEvent.click(screen.getByRole("button", { name: "B を出す" }));
    fireEvent.click(screen.getByRole("button", { name: "A を閉じる" }));

    expect(
      screen.getAllByRole("alert").map((toast) => toast.textContent),
    ).toEqual(["B の失敗です。"]);
  });
});
