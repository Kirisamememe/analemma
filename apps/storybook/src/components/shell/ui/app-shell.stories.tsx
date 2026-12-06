import type { Meta, StoryObj } from "@storybook/react-vite";

import { Center } from "@analemma/ui/layout/center";
import { Heading } from "@analemma/ui/layout/heading";
import { Stack } from "@analemma/ui/layout/stack";
import { Text } from "@analemma/ui/layout/text";

import { AppShell } from "@/components/shell/ui/app-shell";

const meta = {
  title: "components/shell/AppShell",
  component: AppShell,
  args: {
    children: (
      <Center width="page">
        <Stack gap={2}>
          <Heading level={1}>Stilus</Heading>
          <Text>画面の地と、中身の上下の余白を持つ骨組みです。</Text>
        </Stack>
      </Center>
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
        <Center width="sm">
          <Text variant="label">ナビの見本</Text>
        </Center>
      </aside>
    ),
  },
};
