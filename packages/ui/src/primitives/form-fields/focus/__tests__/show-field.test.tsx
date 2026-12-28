import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, spyOn, test } from "bun:test";

import { showField } from "@analemma/ui/primitives/form-fields/focus/show-field";

afterEach(cleanup);

const show = (
  field: Element | null,
  options: Parameters<typeof showField>[1],
) => {
  if (field === null) throw new Error("欄がありません");

  using scroll = spyOn(Element.prototype, "scrollIntoView");

  showField(field, options);

  return {
    shown: scroll.mock.contexts.map((element) =>
      element instanceof Element ? element.textContent : undefined,
    ),
    how: scroll.mock.calls.flat(),
  };
};

describe("showField", () => {
  test("1つの欄は、選んだ位置に見せ、使えない要素を飛ばして focus を移す", () => {
    const { container } = render(
      <div>
        数
        <button aria-label="減らす" disabled type="button" />
        <input aria-label="件数" />
      </div>,
    );

    expect(show(container.firstElementChild, { block: "nearest" })).toEqual({
      shown: ["数"],
      how: [{ behavior: "instant", block: "nearest" }],
    });
    expect(document.activeElement).toBe(screen.getByRole("textbox"));
  });

  test("見出しのあるまとまりは、見出しを画面の真ん中に見せる", () => {
    const { container } = render(
      <div>
        <fieldset aria-labelledby="rows">
          <span id="rows">行</span>
          <input aria-label="名前" />
        </fieldset>
      </div>,
    );

    expect(
      show(container.firstElementChild, { block: "nearest", isSmooth: true }),
    ).toEqual({
      shown: ["行"],
      how: [{ behavior: "smooth", block: "center" }],
    });
    expect(document.activeElement).toBe(screen.getByRole("textbox"));
  });

  test("自分で focus を受け取れるまとまりには、中の欄でなく、まとまりに focus を移す", () => {
    render(
      <fieldset aria-labelledby="rows" tabIndex={-1}>
        <span id="rows">行</span>
        <input aria-label="名前" />
      </fieldset>,
    );

    const group = screen.getByRole("group", { name: "行" });

    show(group, { block: "nearest" });
    expect(document.activeElement).toBe(group);
  });
});
