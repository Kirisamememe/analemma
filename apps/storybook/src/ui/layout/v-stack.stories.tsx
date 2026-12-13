import type { Meta, StoryObj } from "@storybook/react-vite";

import { VStack } from "@analemma/ui/layout";
import { Text } from "@analemma/ui/typography";

const ITEMS = (
  <>
    <Text>MacBook Air</Text>
    <Text>iPhone</Text>
    <Text>YubiKey</Text>
  </>
);

const meta = {
  title: "layout/VStack",
  component: VStack,
  args: { gap: 2, children: ITEMS },
  parameters: { stage: "fill" },
} satisfies Meta<typeof VStack>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WideGap: Story = { args: { gap: 8 } };

export const Centered: Story = { args: { align: "center" } };
