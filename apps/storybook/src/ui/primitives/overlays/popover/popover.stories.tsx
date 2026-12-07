import type { Meta, StoryObj } from "@storybook/react-vite";

import { VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Popover } from "@analemma/ui/primitives/overlays";
import { Text } from "@analemma/ui/typography";

const meta = {
  title: "primitives/Popover",
  component: Popover,
  args: {
    label: "詳細のパネル",
    trigger: <Button size="sm">パネルを開く</Button>,
    children: (
      <VStack gap={2}>
        <Text variant="label">パネルの見出し</Text>
        <Text tone="muted" variant="caption">
          トリガーを押すと開く、汎用的なパネルの中身。
        </Text>
      </VStack>
    ),
  },
} satisfies Meta<typeof Popover>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

export const Open: Story = { args: { defaultOpen: true } };
