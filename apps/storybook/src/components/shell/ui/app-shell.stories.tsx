import type { Meta, StoryObj } from "@storybook/react-vite";

import { VStack } from "@analemma/ui/layout";
import { Heading, Text } from "@analemma/ui/typography";

import { AppShell } from "@/components/shell/ui/app-shell";
import { PageContainer } from "@/components/shell/ui/page-container";

const meta = {
  title: "components/shell/AppShell",
  component: AppShell,
  args: {
    children: (
      <PageContainer width="page">
        <VStack gap={2}>
          <Heading level={1}>Stilus</Heading>
          <Text>画面の背景と、中身の上下の余白を持つレイアウトです。</Text>
        </VStack>
      </PageContainer>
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
        <PageContainer width="narrow">
          <Text variant="label">ナビの見本</Text>
        </PageContainer>
      </aside>
    ),
  },
};
