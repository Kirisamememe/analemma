import type { Meta, StoryObj } from "@storybook/react-vite";

import { VStack } from "@analemma/ui/layout";
import { ConstrainedBox } from "@analemma/ui/layout/constrained-box";
import { Heading, Text } from "@analemma/ui/typography";

import { AppShell } from "@/components/shell/ui/app-shell";

const meta = {
  title: "components/shell/AppShell",
  component: AppShell,
  args: {
    children: (
      <ConstrainedBox width="page">
        <VStack gap={2}>
          <Heading level={1}>Stilus</Heading>
          <Text>画面の地と、中身の上下の余白を持つ骨組みです。</Text>
        </VStack>
      </ConstrainedBox>
    ),
  },
  parameters: { layout: "fullscreen", stage: null },
} satisfies Meta<typeof AppShell>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithNav: Story = {
  args: {
    nav: (
      <aside>
        <ConstrainedBox width="sm">
          <Text variant="label">ナビの見本</Text>
        </ConstrainedBox>
      </aside>
    ),
  },
};
