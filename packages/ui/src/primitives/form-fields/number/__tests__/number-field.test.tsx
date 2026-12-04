import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test } from "bun:test";

import { Form } from "@analemma/ui/primitives/form";
import { NumberField } from "@analemma/ui/primitives/form-fields/number/number-field";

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

  test("確定前の数値を打つと onUncommittedChange(true) を呼び、再描画で重複通知せず、取り除かれたときに false で呼ぶ", async () => {
    const events: boolean[] = [];

    const draw = () => (
      <NumberField
        decrementLabel="値を減らす"
        incrementLabel="値を増やす"
        label="値"
        name="value"
        value={7}
        onUncommittedChange={(active) => {
          events.push(active);
        }}
      />
    );

    const { rerender, unmount } = render(draw());

    expect(events).toEqual([]);

    const input = screen.getByRole("textbox", { name: "値" });

    await userEvent.type(input, "{End}2");
    expect(events).toEqual([true]);

    rerender(draw());
    expect(events).toEqual([true]);

    unmount();
    expect(events).toEqual([true, false]);
  });
});
