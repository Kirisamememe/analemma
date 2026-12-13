import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { VStack } from "@analemma/ui/layout";
import { Icon } from "@analemma/ui/primitives/graphics";
import { Text } from "@analemma/ui/typography";

import { DashedButton } from "@/components/actions/ui/dashed-button";

const meta = {
  title: "components/actions/DashedButton",
  component: DashedButton,
  parameters: { stage: "fill" },
  args: {
    onPress: fn<() => void>(),
    children: (
      <>
        <Icon name="plus" />
        トークンを発行
      </>
    ),
  },
} satisfies Meta<typeof DashedButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithDescription: Story = {
  args: {
    children: (
      <>
        <Icon name="plus" />
        <VStack as="span" gap={1}>
          <Text as="span" variant="label">
            画像を選ぶ
          </Text>
          <Text as="span" tone="muted" variant="caption">
            JPEG・PNG・WebP・AVIF・HEIC(最大 50 MB)
          </Text>
        </VStack>
      </>
    ),
  },
};
