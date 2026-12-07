import type { Meta, StoryObj } from "@storybook/react-vite";

import { ZStack } from "@analemma/ui/layout";
import { Badge } from "@analemma/ui/primitives/badge";
import { Text } from "@analemma/ui/typography";

const meta = {
  title: "layout/ZStack",
  component: ZStack,
  args: {
    align: "center",
    children: (
      <>
        <Text variant="label">背景のテキスト</Text>
        <Badge tone="info">重ねたバッジ</Badge>
      </>
    ),
  },
} satisfies Meta<typeof ZStack>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
