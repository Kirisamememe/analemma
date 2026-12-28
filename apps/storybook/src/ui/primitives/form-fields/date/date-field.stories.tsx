import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { Button } from "@analemma/ui/primitives/button";
import { Form } from "@analemma/ui/primitives/form";
import { DateField } from "@analemma/ui/primitives/form-fields/date/date-field";

const meta = {
  title: "primitives/DateField",
  component: DateField,
  parameters: { stage: "fill" },
  args: {
    name: "published",
    label: "公開日",
    description: "記事に表示する日付です",
    incompleteMessage: "年・月・日を入力してください。",
  },
} satisfies Meta<typeof DateField>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Filled: Story = { args: { defaultValue: "2024-02-29" } };

export const Required: Story = { args: { requiredLabel: "必須" } };

export const ReadOnly: Story = {
  args: { defaultValue: "2024-02-29", isReadOnly: true },
};

export const Disabled: Story = {
  args: { defaultValue: "2024-02-29", isDisabled: true },
};

export const Invalid: Story = {
  decorators: [
    (Story) => (
      <Form
        onSubmit={fn<(data: FormData) => void>()}
        validationErrors={{ published: "公開日を確認してください。" }}
      >
        <Story />
      </Form>
    ),
  ],
  args: { defaultValue: "2024-02-29" },
};

export const InForm: Story = {
  decorators: [
    (Story) => (
      <Form onSubmit={fn<(data: FormData) => void>()}>
        <Story />
        <Button type="submit">保存</Button>
      </Form>
    ),
  ],
  args: { requiredLabel: "必須" },
};

export const Changed: Story = {
  args: { changedLabel: "変更あり", defaultValue: "2024-02-29" },
};
