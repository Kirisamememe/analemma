import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "@analemma/ui/primitives/button";

import { EmptyState } from "@/components/states/ui/empty-state";

const meta = {
  title: "components/states/EmptyState",
  component: EmptyState,
  args: {
    icon: "file-text",
    title: "ページモジュールはまだありません",
    description: "作成したページモジュールは、ここに表示されます",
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
