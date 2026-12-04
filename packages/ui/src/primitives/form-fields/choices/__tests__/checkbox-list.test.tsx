import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, mock, test } from "bun:test";

import { CheckboxList } from "@analemma/ui/primitives/form-fields/choices/checkbox-list";

afterEach(cleanup);

const STATUSES = [
  { value: "published", label: "公開", detail: "12" },
  { value: "unpublished", label: "未公開", detail: "3" },
  { value: "archived", label: "保管", isDisabled: true },
] as const;

type Status = (typeof STATUSES)[number]["value"];

const renderList = (value: readonly Status[]) => {
  const onChange = mock((_: Status[]) => {});

  render(
    <CheckboxList
      label="状態"
      options={STATUSES}
      value={value}
      onChange={onChange}
    />,
  );

  return onChange;
};

describe("CheckboxList", () => {
  test("渡した値の選択肢だけを、チェックした状態で伝える", () => {
    renderList(["unpublished"]);

    expect(screen.getAllByRole("checkbox", { checked: true })).toEqual([
      screen.getByRole("checkbox", { name: "未公開 3" }),
    ]);
  });

  test("補足のある選択肢は、補足も名前に含めて読み上げる", () => {
    renderList([]);

    expect(screen.getByRole("checkbox", { name: "公開 12" })).toBeDefined();
    expect(screen.getByRole("checkbox", { name: "保管" })).toBeDefined();
  });

  test("無効な選択肢は押しても選べず、ほかの選択肢は選べる", async () => {
    const onChange = renderList([]);
    const disabled = screen.getByRole("checkbox", { name: "保管" });
    expect(disabled.hasAttribute("disabled")).toBe(true);
    await userEvent.click(disabled);
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("checkbox", { name: "公開 12" }));
    expect(onChange.mock.calls).toEqual([[["published"]]]);
  });

  test("チェックを足すと足した値を含めて選べる値の順で渡し、外すと除いて渡す", async () => {
    const onChange = renderList(["unpublished"]);

    await userEvent.click(screen.getByRole("checkbox", { name: "公開 12" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "未公開 3" }));

    expect(onChange.mock.calls).toEqual([[["published", "unpublished"]], [[]]]);
  });
});
