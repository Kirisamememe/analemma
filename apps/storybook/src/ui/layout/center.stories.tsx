import type { Meta, StoryObj } from "@storybook/react-vite";

import { Center } from "@analemma/ui/layout";
import { Icon } from "@analemma/ui/primitives/graphics";
import { Text } from "@analemma/ui/typography";

const meta = {
  title: "layout/Center",
  component: Center,
  args: {
    children: <Icon name="image" size="lg" />,
  },
} satisfies Meta<typeof Center>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const InlineOutput: Story = {
  args: {
    as: "output",
    inline: true,
    children: <Text as="span">公開中</Text>,
  },
};
