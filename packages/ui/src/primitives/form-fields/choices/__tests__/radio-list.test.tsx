import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, mock, test } from "bun:test";

import { RadioList } from "@analemma/ui/primitives/form-fields/choices/radio-list";

afterEach(cleanup);

const ORDERS = [
  { value: "written", label: "書いた順" },
  { value: "published", label: "公開した順", detail: "公開した記事だけ" },
] as const;

const renderList = () => {
  const onChange = mock((_: "written" | "published") => {});

  render(
    <RadioList
      label="並び順"
      options={ORDERS}
      value="written"
      onChange={onChange}
    />,
  );

  return onChange;
};

describe("RadioList", () => {
  test("渡した値の選択肢だけを、選んだ状態で伝える", () => {
    renderList();

    expect(
      screen.getByRole("radio", { name: "書いた順", checked: true }),
    ).toBeDefined();
    expect(
      screen.getByRole("radio", {
        name: "公開した順 公開した記事だけ",
        checked: false,
      }),
    ).toBeDefined();
  });

  test("別の選択肢を選ぶと、その値を渡す", async () => {
    const onChange = renderList();

    await userEvent.click(
      screen.getByRole("radio", { name: "公開した順 公開した記事だけ" }),
    );

    expect(onChange.mock.calls).toEqual([["published"]]);
  });
});
