import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  mock,
  spyOn,
  test,
} from "bun:test";
import { createRef } from "react";

import { Form } from "@analemma/ui/primitives/form";
import { DateField } from "@analemma/ui/primitives/form-fields/date/date-field";
import type { UncommittedInputHandle } from "@analemma/ui/primitives/form-fields/parts/uncommitted-input";

afterEach(cleanup);

describe("DateField", () => {
  test("最初の segment を探せて、ラベルと補足を読み上げること", () => {
    render(
      <DateField
        incompleteMessage="年・月・日を入力してください。"
        description="記事に表示する日付です。"
        label="公開日"
        name="published"
      />,
    );

    expect(
      screen.getByRole("spinbutton", {
        name: /month.*公開日/iv,
        description: "記事に表示する日付です。",
      }),
    ).toBeDefined();
  });

  test("空欄は空文字、読み取り専用の日付はその値を送り、無効な入力欄は送らないこと", async () => {
    const values: (FormDataEntryValue | null)[] = [];

    render(
      <Form
        onSubmit={(data) => {
          values.push(
            data.get("empty"),
            data.get("readOnly"),
            data.get("disabled"),
          );
        }}
      >
        <DateField
          incompleteMessage="年・月・日を入力してください。"
          label="公開日"
          name="empty"
        />
        <DateField
          incompleteMessage="年・月・日を入力してください。"
          defaultValue="2024-02-29"
          isReadOnly
          label="作成日"
          name="readOnly"
        />
        <DateField
          incompleteMessage="年・月・日を入力してください。"
          defaultValue="2024-02-29"
          isDisabled
          label="更新日"
          name="disabled"
        />
        <button type="submit">保存</button>
      </Form>,
    );

    await userEvent.click(screen.getByRole("button", { name: "保存" }));
    expect(values).toEqual(["", "2024-02-29", null]);
  });

  test("server が断った日付の知らせを、segment の説明として読み上げること", () => {
    render(
      <Form
        onSubmit={() => undefined}
        validationErrors={{ published: "公開日を確認してください。" }}
      >
        <DateField
          incompleteMessage="年・月・日を入力してください。"
          defaultValue="2024-02-29"
          label="公開日"
          name="published"
        />
      </Form>,
    );

    expect(
      screen.getByRole("spinbutton", {
        name: /day.*公開日/iv,
        description: /公開日を確認してください。/v,
      }),
    ).toBeDefined();
  });
});

describe("日付の未完の検証", () => {
  beforeEach(() => {
    const selection = window.getSelection();

    if (selection === null) {
      throw new Error("Selection を取得できませんでした。");
    }

    spyOn(selection, "collapse").mockImplementation(() => undefined);
  });

  afterEach(() => {
    mock.restore();
  });

  test("一部を消した日付は送れず、補うと送れること", async () => {
    const values: (FormDataEntryValue | null)[] = [];
    const user = userEvent.setup();

    render(
      <Form
        onSubmit={(data) => {
          values.push(data.get("published"));
        }}
      >
        <DateField
          incompleteMessage="年・月・日を入力してください。"
          defaultValue="2024-02-01"
          label="公開日"
          name="published"
        />
        <button type="submit">保存</button>
      </Form>,
    );

    const day = screen.getByRole("spinbutton", { name: /day.*公開日/iv });
    const submit = screen.getByRole("button", { name: "保存" });

    await user.click(day);
    await user.keyboard("{Backspace}");
    await user.click(submit);
    expect(values).toEqual([]);

    await user.click(day);
    await user.keyboard("2");
    await user.click(submit);
    expect(values).toEqual(["2024-02-02"]);
  });

  test("未完の日付を外から完全な日付に置き換えるとその値を送れること", async () => {
    const values: (FormDataEntryValue | null)[] = [];
    const user = userEvent.setup();

    const form = (value: string) => (
      <Form
        onSubmit={(data) => {
          values.push(data.get("published"));
        }}
      >
        <DateField
          incompleteMessage="年・月・日を入力してください。"
          label="公開日"
          name="published"
          validationBehavior="aria"
          value={value}
        />
        <button type="button">次へ</button>
        <button type="submit">保存</button>
      </Form>
    );

    const { rerender } = render(form("2024-02-01"));
    const day = screen.getByRole("spinbutton", { name: /day.*公開日/iv });

    await user.click(day);
    await user.keyboard("{Backspace}");
    await user.click(screen.getByRole("button", { name: "次へ" }));
    expect(screen.getByText("年・月・日を入力してください。")).toBeDefined();
    rerender(form("2024-03-02"));
    expect(screen.queryByText("年・月・日を入力してください。")).toBeNull();

    await user.click(screen.getByRole("button", { name: "保存" }));
    expect(values).toEqual(["2024-03-02"]);
  });

  test("年だけを入力している間は確定前と答え、月と日もそろえると確定と答え、欄が外れたら ref を空にすること", async () => {
    const user = userEvent.setup();
    const input = createRef<UncommittedInputHandle>();

    const { unmount } = render(
      <DateField
        incompleteMessage="年・月・日を入力してください。"
        label="公開日"
        name="published"
        uncommittedRef={input}
      />,
    );

    const enter = async (name: RegExp, value: string) => {
      await user.click(screen.getByRole("spinbutton", { name }));
      await user.keyboard(value);
    };

    expect(input.current?.isUncommitted()).toBe(false);

    await enter(/year.*公開日/iv, "2026");
    expect(input.current?.isUncommitted()).toBe(true);

    await enter(/month.*公開日/iv, "12");
    await enter(/day.*公開日/iv, "24");
    expect(input.current?.isUncommitted()).toBe(false);

    unmount();
    expect(input.current).toBeNull();
  });
});
