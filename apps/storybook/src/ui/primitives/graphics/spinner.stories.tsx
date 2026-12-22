import type { Meta, StoryObj } from "@storybook/react-vite";

import { HStack, VStack } from "@analemma/ui/layout";
import { Spinner } from "@analemma/ui/primitives/graphics/spinner";
import { Text } from "@analemma/ui/typography";

const meta = {
  title: "primitives/Spinner",
  component: Spinner,
} satisfies Meta<typeof Spinner>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

const SIZES = ["xs", "sm", "md"] as const;

export const Sizes: Story = {
  /** 大きさごとに、線の太さと文字との釣り合いを見比べる。 */
  render: () => (
    <VStack gap={3}>
      {SIZES.map((size) => (
        <HStack align="center" gap={2} key={size}>
          <Spinner size={size} />
          <Text>{size}</Text>
        </HStack>
      ))}
    </VStack>
  ),
};
