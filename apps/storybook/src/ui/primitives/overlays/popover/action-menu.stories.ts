import type { Meta, StoryObj } from "@storybook/react-vite";

import { ActionMenu } from "@analemma/ui/primitives/overlays";

const meta = {
  title: "primitives/ActionMenu",
  component: ActionMenu<string>,
  args: {
    label: "「秋の奈良で、フィルムを3本使い切った」の操作",
    items: [
      { id: "unpublish", label: "非公開にする", icon: "eye-off" },
      {
        id: "delete",
        label: "削除する…",
        icon: "trash-2",
        danger: true,
        separated: true,
      },
    ],
    onAction: () => {},
  },
} satisfies Meta<typeof ActionMenu<string>>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

export const Open: Story = { args: { defaultOpen: true } };

export const WithDisabledItem: Story = {
  args: {
    defaultOpen: true,
    label: "「無題」の操作",
    items: [
      {
        id: "save",
        label: "非公開として保存",
        icon: "eye-off",
        description: "タイトルを付けると保存できます",
        isDisabled: true,
      },
      {
        id: "delete",
        label: "削除する…",
        icon: "trash-2",
        danger: true,
        separated: true,
      },
    ],
  },
};
