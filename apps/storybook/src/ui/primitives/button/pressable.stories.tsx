import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { Pressable } from "@analemma/ui/primitives/button";
import { Text } from "@analemma/ui/typography";

const meta = {
  title: "primitives/Pressable",
  component: Pressable,
  args: {
    children: <Text as="span">見た目を持たないボタン</Text>,
    onPress: fn<() => void>(),
  },
} satisfies Meta<typeof Pressable>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
