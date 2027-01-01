import type { Meta, StoryObj } from "@storybook/react-vite";

import { AssignedTag } from "@/components/tags/ui/assigned-tag";

const meta = {
  title: "components/tags/AssignedTag",
  component: AssignedTag,
  args: {
    name: "朝の散歩",
    removeLabel: "「朝の散歩」をこの画像から外す",
    onRemove: () => undefined,
  },
} satisfies Meta<typeof AssignedTag>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Assigned: Story = {};
export const Saving: Story = { args: { isDisabled: true } };
