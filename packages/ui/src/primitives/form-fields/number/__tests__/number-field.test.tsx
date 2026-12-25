import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test } from "bun:test";
import { createRef } from "react";

import { Form } from "@analemma/ui/primitives/form";
import { NumberField } from "@analemma/ui/primitives/form-fields/number/number-field";
import type { UncommittedInputHandle } from "@analemma/ui/primitives/form-fields/parts/uncommitted-input";

afterEach(cleanup);

describe("NumberField", () => {
  test("ラベルで入力欄を探せて、補足を入力欄の説明として読み上げる", () => {
    render(
      <NumberField
        decrementLabel="値を減らす"
        incrementLabel="値を増やす"
        description="小数も入力できます。"
        label="値"
        name="value"
      />,
    );

    expect(
      screen.getByRole("textbox", {
        name: "値",
        description: "小数も入力できます。",
      }),
    ).toBeDefined();
  });

  test("上下の矢印キーと増減ボタンで値を変えられる", async () => {
    render(
      <NumberField
        decrementLabel="値を減らす"
        incrementLabel="値を増やす"
        defaultValue={4}
        label="値"
        name="value"
      />,
    );

    const input = screen.getByRole<HTMLInputElement>("textbox", { name: "値" });

    await userEvent.tab();
    expect(document.activeElement).toBe(input);
    await userEvent.keyboard("{ArrowUp}");
    expect(input.value).toBe("5");
    await userEvent.keyboard("{ArrowDown}");
    expect(input.value).toBe("4");
    await userEvent.click(screen.getByRole("button", { name: "値を増やす" }));
    expect(input.value).toBe("5");
    await userEvent.click(screen.getByRole("button", { name: "値を減らす" }));
    expect(input.value).toBe("4");
  });

  test("千より大きい値も、桁区切りを入れずに出す", async () => {
    render(
      <NumberField
        decrementLabel="値を減らす"
        incrementLabel="値を増やす"
        defaultValue={2014}
        label="年"
        name="year"
      />,
    );

    const input = screen.getByRole<HTMLInputElement>("textbox", { name: "年" });

    expect(input.value).toBe("2014");
    await userEvent.clear(input);
    await userEvent.type(input, "1234567.5");
    await userEvent.tab();
    expect(input.value).toBe("1234567.5");
  });

  test("入力欄から focus を移しても、負の小数を丸めずに送る", async () => {
    const values: (FormDataEntryValue | null)[] = [];

    render(
      <Form
        onSubmit={(data) => {
          values.push(data.get("value"));
        }}
      >
        <NumberField
          decrementLabel="値を減らす"
          incrementLabel="値を増やす"
          label="値"
          name="value"
        />
        <button type="submit">保存</button>
      </Form>,
    );

    await userEvent.type(
      screen.getByRole("textbox", { name: "値" }),
      "-1234.567890123",
    );
    await userEvent.tab();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "保存" }),
    );
    await userEvent.keyboard("{Enter}");
    expect(values).toEqual(["-1234.567890123"]);
  });

  test("server が断った入力の知らせを、入力欄の説明として読み上げる", () => {
    render(
      <Form
        onSubmit={() => undefined}
        validationErrors={{ value: "値を確認してください。" }}
      >
        <NumberField
          decrementLabel="値を減らす"
          incrementLabel="値を増やす"
          label="値"
          name="value"
        />
      </Form>,
    );

    expect(
      screen.getByRole("textbox", {
        name: "値",
        description: "値を確認してください。",
      }),
    ).toBeDefined();
  });

  test("数値を打っている間は確定前と答え、欄が外れたら ref を空にする", async () => {
    const input = createRef<UncommittedInputHandle>();

    const { unmount } = render(
      <NumberField
        decrementLabel="値を減らす"
        incrementLabel="値を増やす"
        label="値"
        name="value"
        uncommittedRef={input}
        value={7}
      />,
    );

    expect(input.current?.isUncommitted()).toBe(false);

    await userEvent.type(screen.getByRole("textbox", { name: "値" }), "{End}2");
    expect(input.current?.isUncommitted()).toBe(true);

    unmount();
    expect(input.current).toBeNull();
  });
});
