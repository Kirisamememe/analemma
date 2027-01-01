import type { Meta, StoryObj } from "@storybook/react-vite";

import { ActionMenu } from "@analemma/ui/primitives/overlays";

const meta = {
  title: "primitives/ActionMenu",
  component: ActionMenu<string>,
  args: {
    label: "「秋の奈良で、フィルムを3本使い切った」の操作",
    items: [
      { id: "publish", label: "公開する", icon: "globe" },
      { id: "unpublish", label: "非公開にする", icon: "eye-off" },
    ],
    onAction: () => {},
  },
} satisfies Meta<typeof ActionMenu<string>>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

export const Open: Story = { args: { defaultOpen: true } };

export const Pending: Story = {
  args: { isPending: true, pendingLabel: "アップロード中" },
};
