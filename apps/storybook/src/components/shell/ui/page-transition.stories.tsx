import type { Meta, StoryObj } from "@storybook/react-vite";

import { VStack } from "@analemma/ui/layout";
import { ConstrainedBox } from "@analemma/ui/layout/constrained-box";
import { Heading, Text } from "@analemma/ui/typography";

import { PageTransition } from "@/components/shell/ui/page-transition";

const meta = {
  title: "components/shell/PageTransition",
  component: PageTransition,
  args: {
    children: (
      <ConstrainedBox width="page">
        <VStack gap={2}>
          <Heading level={1}>Stilus</Heading>
          <Text>画面を開くと、中身が下から浮かび上がります。</Text>
        </VStack>
      </ConstrainedBox>
    ),
  },
  parameters: { layout: "fullscreen", stage: null },
} satisfies Meta<typeof PageTransition>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
