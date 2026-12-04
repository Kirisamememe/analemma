import type { Meta, StoryObj } from "@storybook/react-vite";

import { Separator } from "@analemma/ui/primitives/separator";

const meta = {
  title: "primitives/Separator",
  component: Separator,
  parameters: { stage: "fill" },
} satisfies Meta<typeof Separator>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
