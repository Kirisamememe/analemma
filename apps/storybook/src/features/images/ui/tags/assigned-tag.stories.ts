import type { Meta, StoryObj } from "@storybook/react-vite";

import { AssignedTag } from "@/features/images/ui/tags/assigned-tag";

const meta = {
  title: "features/images/AssignedTag",
  component: AssignedTag,
  args: {
    name: "朝の散歩",
    removeLabel: "朝の散歩をこの画像から外す",
    onRemove: () => undefined,
  },
} satisfies Meta<typeof AssignedTag>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Assigned: Story = {};
export const Saving: Story = { args: { isDisabled: true } };
