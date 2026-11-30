import type { Meta, StoryObj } from "@storybook/react-vite";

import { CountBadge } from "@analemma/ui/primitives/graphics/count-badge";

const meta = {
  title: "primitives/CountBadge",
  component: CountBadge,
  args: { id: "photo-count", count: 12, description: "12枚" },
} satisfies Meta<typeof CountBadge>;

export default meta;

export const Default: StoryObj<typeof meta> = {};

export const Compact: StoryObj<typeof meta> = { args: { compact: true } };

export const Unknown: StoryObj<typeof meta> = {
  args: { count: undefined, maximum: 100, description: "", compact: true },
};
