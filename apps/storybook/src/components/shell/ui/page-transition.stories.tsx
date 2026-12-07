import type { Meta, StoryObj } from "@storybook/react-vite";

import { ConstrainedBox } from "@analemma/ui/layout/constrained-box";
import { Stack } from "@analemma/ui/layout/stack";
import { Heading, Text } from "@analemma/ui/typography";

import { PageTransition } from "@/components/shell/ui/page-transition";

const meta = {
  title: "components/shell/PageTransition",
  component: PageTransition,
  args: {
    children: (
      <ConstrainedBox width="page">
        <Stack gap={2}>
          <Heading level={1}>Stilus</Heading>
          <Text>画面を開くと、中身が下から浮かび上がります。</Text>
        </Stack>
      </ConstrainedBox>
    ),
  },
  parameters: { layout: "fullscreen", stage: null },
} satisfies Meta<typeof PageTransition>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
