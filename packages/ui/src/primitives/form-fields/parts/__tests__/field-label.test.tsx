import {
  cleanup,
  render as renderElement,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";
import type { ReactElement } from "react";

import { Select } from "@analemma/ui/primitives/form-fields/choices/select/select";
import { DateField } from "@analemma/ui/primitives/form-fields/date/date-field";
import { NumberField } from "@analemma/ui/primitives/form-fields/number/number-field";
import { TextArea } from "@analemma/ui/primitives/form-fields/text-area";
import { TextField } from "@analemma/ui/primitives/form-fields/text-field";

afterEach(cleanup);

const FIELDS: readonly {
  /** 入力欄を描く部品の名前。 */
  readonly name: string;
  /** 入力が要るかを受けて、ラベルを「名前」にした入力欄を描く関数。 */
  readonly render: (isRequired: boolean) => ReactElement;
}[] = [
  {
    name: "TextField",
    render: (isRequired) => (
      <TextField
        requiredLabel={isRequired ? "必須" : undefined}
        label="名前"
        name="name"
      />
    ),
  },
  {
    name: "TextArea",
    render: (isRequired) => (
      <TextArea
        requiredLabel={isRequired ? "必須" : undefined}
        label="名前"
        name="name"
      />
    ),
  },
  {
    name: "NumberField",
    render: (isRequired) => (
      <NumberField
        decrementLabel="値を減らす"
        incrementLabel="値を増やす"
        requiredLabel={isRequired ? "必須" : undefined}
        label="名前"
        name="name"
      />
    ),
  },
  {
    name: "Select",
    render: (isRequired) => (
      <Select
        noneLabel="選択なし"
        placeholder="選択してください"
        requiredLabel={isRequired ? "必須" : undefined}
        label="名前"
        name="name"
        options={[{ value: "a", label: "A" }]}
      />
    ),
  },
  {
    name: "DateField",
    render: (isRequired) => (
      <DateField
        incompleteMessage="年・月・日を入力してください。"
        requiredLabel={isRequired ? "必須" : undefined}
        label="名前"
        name="name"
      />
    ),
  },
];

describe("入力欄のラベル", () => {
  test.each(FIELDS)(
    "$name は、必須のときだけラベルに「必須」を添える",
    ({ render }) => {
      const { rerender } = renderElement(render(true));

      expect(screen.getByText("必須")).toBeDefined();

      rerender(render(false));

      expect(screen.queryByText("必須")).toBeNull();
    },
  );

  test("「必須」は、入力欄の名前に含めない", () => {
    renderElement(<TextField requiredLabel="必須" label="名前" name="name" />);

    expect(
      screen.getByRole<HTMLInputElement>("textbox", { name: "名前" }).required,
    ).toBe(true);
  });

  test("「任意」を渡すと、ラベルに添え、入力欄の名前には含めず、入力を必須にしない", () => {
    renderElement(<TextField optionalLabel="任意" label="名前" name="name" />);

    expect(screen.getByText("任意")).toBeDefined();
    expect(
      screen.getByRole<HTMLInputElement>("textbox", { name: "名前" }).required,
    ).toBe(false);
  });

  test("「変更あり」を渡すと「必須」の後にも添え、入力欄の名前には含めない", () => {
    renderElement(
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
    renderElement(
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
