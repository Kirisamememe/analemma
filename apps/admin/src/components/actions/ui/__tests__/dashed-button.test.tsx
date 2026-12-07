import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test } from "bun:test";
import { createRef } from "react";

import { FileTrigger } from "@analemma/ui/primitives/file-trigger";

import { DashedButton } from "../dashed-button";

describe("DashedButton", () => {
  afterEach(cleanup);

  test("押すと onPress を呼び、無効なときは呼ばず、ref を button 要素へ渡す", async () => {
    let pressed = 0;
    const ref = createRef<HTMLButtonElement>();

    const { rerender } = render(
      <DashedButton
        onPress={() => {
          pressed += 1;
        }}
        ref={ref}
      >
        項目を追加
      </DashedButton>,
    );

    const button = screen.getByRole("button", { name: "項目を追加" });

    expect(ref.current?.tagName).toBe("BUTTON");
    await userEvent.click(button);
    expect(pressed).toBe(1);

    rerender(
      <DashedButton
        isDisabled
        onPress={() => {
          pressed += 1;
        }}
        ref={ref}
      >
        項目を追加
      </DashedButton>,
    );

    await userEvent.click(button);
    expect(pressed).toBe(1);
  });

  test("FileTrigger の内側に置くと押下でファイル選択を開ける", async () => {
    render(
      <FileTrigger onSelect={() => undefined}>
        <DashedButton>ファイルを選ぶ</DashedButton>
      </FileTrigger>,
    );

    const button = screen.getByRole("button", { name: "ファイルを選ぶ" });

    await userEvent.click(button);
    expect(button.tagName).toBe("BUTTON");
  });
});
