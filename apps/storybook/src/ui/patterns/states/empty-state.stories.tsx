import type { Meta, StoryObj } from "@storybook/react-vite";

import { EmptyState } from "@analemma/ui/patterns/states/empty-state";
import { Button } from "@analemma/ui/primitives/button";

const meta = {
  title: "patterns/EmptyState",
  component: EmptyState,
  args: {
    icon: "file-text",
    title: "ページモジュールはまだありません",
    description: "作ったページモジュールは、ここに並びます。",
  },
  parameters: { stage: "fill" },
} satisfies Meta<typeof EmptyState>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithActions: Story = {
  args: { actions: <Button tone="primary">ページモジュールを作る</Button> },
};

export const TitleOnly: Story = { args: { description: undefined } };
