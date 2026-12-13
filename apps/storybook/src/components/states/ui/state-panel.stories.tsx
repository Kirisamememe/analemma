import type { Meta, StoryObj } from "@storybook/react-vite";

import { VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Heading, Text } from "@analemma/ui/typography";

import { StatePanel } from "@/components/states/ui/state-panel";

const meta = {
  title: "components/states/StatePanel",
  component: StatePanel,
  args: {
    icon: "file-text",
    tone: "neutral",
    layout: "dashed",
    children: (
      <VStack align="center" gap={1}>
        <Heading level={2}>ページモジュールはまだありません</Heading>
        <Text tone="muted">作ったページモジュールは、ここに並びます。</Text>
      </VStack>
    ),
    actions: <Button tone="primary">ページモジュールを作る</Button>,
  },
  parameters: { stage: "fill" },
} satisfies Meta<typeof StatePanel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Dashed: Story = {};

export const Outlined: Story = {
  args: { icon: "cloud-alert", tone: "danger", layout: "outlined" },
};

export const Screen: Story = {
  args: { icon: "cloud-alert", tone: "danger", layout: "screen" },
};

export const Embedded: Story = {
  args: { icon: "cloud-alert", tone: "danger", layout: "embedded" },
};
