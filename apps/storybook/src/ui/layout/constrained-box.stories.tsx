import type { Meta, StoryObj } from "@storybook/react-vite";

import { ConstrainedBox } from "@analemma/ui/layout/constrained-box";
import { Text } from "@analemma/ui/typography";

const meta = {
  title: "layout/ConstrainedBox",
  component: ConstrainedBox,
  args: {
    width: "sm",
    children: (
      <Text>
        中身の幅を絞り、左右の真ん中に寄せます。ログインの画面のような、狭い中身に使います。
      </Text>
    ),
  },
  parameters: { layout: "fullscreen", stage: null },
} satisfies Meta<typeof ConstrainedBox>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Small: Story = {};

export const Form: Story = { args: { width: "form" } };

export const NestedForm: Story = { args: { width: "nestedForm" } };

export const Page: Story = { args: { width: "page" } };
