import type { Meta, StoryObj } from "@storybook/react-vite";

import { MenuButton } from "@analemma/ui/primitives/overlays";

const meta = {
  title: "primitives/MenuButton",
  component: MenuButton<string>,
  args: {
    label: "見出し",
    items: [
      { id: "paragraph", label: "段落" },
      { id: "1", label: "見出し 1" },
      { id: "2", label: "見出し 2" },
      { id: "3", label: "見出し 3" },
    ],
    onAction: () => {},
  },
} satisfies Meta<typeof MenuButton<string>>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

export const Open: Story = { args: { defaultOpen: true } };
