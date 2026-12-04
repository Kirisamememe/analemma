import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { CheckboxList } from "@analemma/ui/primitives/form-fields/choices/checkbox-list";

const meta = {
  title: "primitives/CheckboxList",
  component: CheckboxList,
  args: {
    label: "状態",
    options: [
      { value: "published", label: "公開中", detail: "113枚" },
      { value: "unpublished", label: "非公開", detail: "14枚" },
      { value: "processing", label: "変換中", detail: "1枚" },
    ],
    value: [],
    onChange: () => {},
  },
  render: function Checks(args) {
    const [value, setValue] = useState<string[]>([...args.value]);

    return (
      <CheckboxList
        label={args.label}
        options={args.options}
        value={value}
        onChange={setValue}
      />
    );
  },
} satisfies Meta<typeof CheckboxList>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Unchecked: Story = {};

export const Checked: Story = { args: { value: ["published"] } };

export const DisabledOption: Story = {
  args: {
    options: [
      ...meta.args.options,
      { value: "failed", label: "変換失敗", detail: "0枚", isDisabled: true },
    ],
  },
};
