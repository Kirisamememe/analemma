import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, mock, test } from "bun:test";

import { confirmSave } from "@/testing/forms/confirm-save";

afterEach(cleanup);

test("確認の Dialog の中の保存だけを押す", async () => {
  const pressed = mock<(place: string) => void>();

  render(
    <>
      <button
        onClick={() => {
          pressed("外");
        }}
        type="button"
      >
        保存
      </button>
      <dialog aria-label="2件の変更を保存しますか？" open>
        <button
          onClick={() => {
            pressed("中");
          }}
          type="button"
        >
          保存
        </button>
      </dialog>
    </>,
  );
  await confirmSave();
  expect(pressed.mock.calls).toEqual([["中"]]);
  expect(screen.getAllByRole("button")).toHaveLength(2);
});
