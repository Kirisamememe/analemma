import type { Meta, StoryObj } from "@storybook/react-vite";

import { CountBadge } from "@/components/list-filters/ui/count-badge";

const meta = {
  title: "components/list-filters/CountBadge",
  component: CountBadge,
  args: { id: "image-count", count: 12, description: "12枚" },
} satisfies Meta<typeof CountBadge>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Selected: Story = { args: { selected: true } };
