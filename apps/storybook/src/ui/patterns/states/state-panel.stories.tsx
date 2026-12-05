import type { Meta, StoryObj } from "@storybook/react-vite";

import { Heading, Stack, Text } from "@analemma/ui/layout";
import { StatePanel } from "@analemma/ui/patterns/states/state-panel";
import { Button } from "@analemma/ui/primitives/button";

const meta = {
  title: "patterns/StatePanel",
  component: StatePanel,
  args: {
    icon: "file-text",
    tone: "neutral",
    layout: "dashed",
    children: (
      <Stack align="center" gap={1}>
        <Heading level={2}>ページモジュールはまだありません</Heading>
        <Text tone="muted">作ったページモジュールは、ここに並びます。</Text>
      </Stack>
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
