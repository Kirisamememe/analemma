import type { Meta, StoryObj } from "@storybook/react-vite";

import { Overlay } from "@analemma/ui/layout";
import { Badge } from "@analemma/ui/primitives/badge";

const meta = {
  title: "layout/Overlay",
  component: Overlay,
  args: {
    placement: "top-end",
    children: <Badge tone="info">重ねた表示</Badge>,
  },
} satisfies Meta<typeof Overlay>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
