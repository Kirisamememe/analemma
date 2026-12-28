import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";

import { TextField } from "@analemma/ui/primitives/form-fields/text-field";

afterEach(cleanup);

describe("入力欄のラベル", () => {
  test("「必須」は、入力欄の名前に含めない", () => {
    render(<TextField requiredLabel="必須" label="名前" name="name" />);

    expect(
      screen.getByRole<HTMLInputElement>("textbox", { name: "名前" }).required,
    ).toBe(true);
  });

  test("「任意」を渡すと、ラベルに添え、入力欄の名前には含めず、入力を必須にしない", () => {
    render(<TextField optionalLabel="任意" label="名前" name="name" />);

    expect(screen.getByText("任意")).toBeDefined();
    expect(
      screen.getByRole<HTMLInputElement>("textbox", { name: "名前" }).required,
    ).toBe(false);
  });

  test("「変更あり」を渡すと「必須」の後にも添え、入力欄の名前には含めない", () => {
    render(
      <TextField
        changedLabel="変更あり"
        requiredLabel="必須"
        label="名前"
        name="name"
      />,
    );

    expect(screen.getByText("必須")).toBeDefined();
    expect(screen.getByText("変更あり")).toBeDefined();
    expect(screen.getByRole("textbox", { name: "名前" })).toBeDefined();
  });

  test("「必須」と「任意」の両方を渡すと、「必須」だけを添える", () => {
    render(
      <TextField
        optionalLabel="任意"
        requiredLabel="必須"
        label="名前"
        name="name"
      />,
    );

    expect(screen.getByText("必須")).toBeDefined();
    expect(screen.queryByText("任意")).toBeNull();
  });
});
