import type { Meta, StoryObj } from "@storybook/react-vite";

import { Center } from "@analemma/ui/layout/center";
import { Heading } from "@analemma/ui/layout/heading";
import { Stack } from "@analemma/ui/layout/stack";
import { Text } from "@analemma/ui/layout/text";

import { PageTransition } from "@/components/shell/ui/page-transition";

const meta = {
  title: "components/shell/PageTransition",
  component: PageTransition,
  args: {
    children: (
      <Center width="page">
        <Stack gap={2}>
          <Heading level={1}>Stilus</Heading>
          <Text>画面を開くと、中身が下から浮かび上がります。</Text>
        </Stack>
      </Center>
    ),
  },
  parameters: { layout: "fullscreen", stage: null },
} satisfies Meta<typeof PageTransition>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
