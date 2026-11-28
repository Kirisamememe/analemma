import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, spyOn, test } from "bun:test";

import { useNavSelectHover } from "../use-nav-select-hover";

afterEach(cleanup);

const Trigger = () => {
  const { attach, hovered, setOpen } = useNavSelectHover();

  return (
    <>
      <button
        ref={attach}
        onClick={() => {
          setOpen(true);
        }}
        type="button"
      >
        開く
      </button>
      <button
        onClick={() => {
          setOpen(false);
        }}
        type="button"
      >
        閉じる
      </button>
      <output>{hovered ? "背景あり" : "背景なし"}</output>
    </>
  );
};

const openList = () => {
  render(<Trigger />);
  const button = screen.getByRole("button", { name: "開く" });
  spyOn(button, "getBoundingClientRect").mockReturnValue(
    new DOMRect(20, 40, 160, 36),
  );
  fireEvent.click(button);
};

describe("useNavSelectHover", () => {
  test("ボタンの位置で一覧を閉じると背景を保ち、マウスが外に出ると消す", () => {
    openList();
    const mouse = { clientX: 50, clientY: 60, pointerType: "mouse" };
    fireEvent.pointerUp(document.body, mouse);
    fireEvent.click(screen.getByRole("button", { name: "閉じる" }));

    const state = screen.getByRole("status");
    expect(state.textContent).toBe("背景あり");
    fireEvent.pointerMove(document.body, { ...mouse, clientY: 80 });
    expect(state.textContent).toBe("背景なし");
  });

  test("ボタンの外でマウスを離したときと、ボタン上でタッチを終えたときは背景を残さない", () => {
    openList();
    const state = screen.getByRole("status");
    fireEvent.pointerUp(document.body, {
      clientX: 50,
      clientY: 80,
      pointerType: "mouse",
    });
    expect(state.textContent).toBe("背景なし");
    fireEvent.pointerUp(document.body, {
      clientX: 50,
      clientY: 60,
      pointerType: "touch",
    });
    expect(state.textContent).toBe("背景なし");
  });
});
