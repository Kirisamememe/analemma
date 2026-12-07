import type { Meta, StoryObj } from "@storybook/react-vite";

import { RefAnchor } from "@analemma/ui/primitives/ref-anchor";

const meta = {
  title: "primitives/RefAnchor",
  component: RefAnchor,
  args: {
    ref: () => undefined,
  },
} satisfies Meta<typeof RefAnchor>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
