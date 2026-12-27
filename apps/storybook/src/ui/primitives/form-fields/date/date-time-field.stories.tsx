import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";

import {
  DateTimeField,
  type DateTimeFieldProps,
} from "@analemma/ui/primitives/form-fields/date/date-time-field";

/** 入れた日時を欄に戻す、呼び出し元の代わりに渡す値。 */
type ControlledProps = Pick<
  DateTimeFieldProps,
  | "name"
  | "label"
  | "incompleteMessage"
  | "value"
  | "requiredLabel"
  | "isReadOnly"
  | "isDisabled"
  | "errorMessage"
>;

/** 入れた日時を欄に戻す、呼び出し元の代わり。 */
const Controlled = ({
  name,
  label,
  incompleteMessage,
  value: initial,
  requiredLabel,
  isReadOnly,
  isDisabled,
  errorMessage,
}: ControlledProps): ReactNode => {
  const [value, setValue] = useState(initial ?? null);

  return (
    <DateTimeField
      errorMessage={errorMessage}
      incompleteMessage={incompleteMessage}
      isDisabled={isDisabled}
      isReadOnly={isReadOnly}
      label={label}
      name={name}
      requiredLabel={requiredLabel}
      value={value}
      onChange={setValue}
    />
  );
};

const meta = {
  title: "primitives/DateTimeField",
  component: DateTimeField,
  parameters: { stage: "fill" },
  args: {
    name: "datetime",
    label: "日時",
    incompleteMessage: "年・月・日・時・分を入力してください",
    value: null,
  },
  render: (args) => (
    <Controlled
      errorMessage={args.errorMessage}
      incompleteMessage={args.incompleteMessage}
      isDisabled={args.isDisabled}
      isReadOnly={args.isReadOnly}
      label={args.label}
      name={args.name}
      requiredLabel={args.requiredLabel}
      value={args.value}
    />
  ),
} satisfies Meta<typeof DateTimeField>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Filled: Story = { args: { value: "2026-12-01T00:30:00Z" } };

export const Required: Story = { args: { requiredLabel: "必須" } };

export const ReadOnly: Story = {
  args: { value: "2026-12-01T00:30:00Z", isReadOnly: true },
};

export const Disabled: Story = {
  args: { value: "2026-12-01T00:30:00Z", isDisabled: true },
};

export const Invalid: Story = {
  args: {
    value: "2026-12-01T00:30:00Z",
    errorMessage: "日時を確認してください",
  },
};

export const Changed: Story = { args: { changedLabel: "変更あり" } };
