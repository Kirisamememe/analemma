import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { RadioList } from "@analemma/ui/primitives/form-fields/choices/radio-list";

const meta = {
  title: "primitives/RadioList",
  component: RadioList,
  args: {
    label: "タグの絞り込み条件",
    options: [
      { value: "any", label: "いずれかを含む", detail: "94枚" },
      { value: "all", label: "すべて含む", detail: "7枚" },
    ],
    value: "any",
    onChange: () => {},
  },
  render: function Choices(args) {
    const [value, setValue] = useState(args.value);

    return (
      <RadioList
        label={args.label}
        options={args.options}
        value={value}
        onChange={setValue}
      />
    );
  },
} satisfies Meta<typeof RadioList<string>>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Any: Story = {};

export const All: Story = { args: { value: "all" } };
