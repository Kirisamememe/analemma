import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "@analemma/ui/primitives/button";
import { InertScope } from "@analemma/ui/primitives/inert-scope";

const meta = {
  title: "primitives/InertScope",
  component: InertScope,
  args: {
    inert: true,
    children: <Button>操作を止めたボタン</Button>,
  },
} satisfies Meta<typeof InertScope>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Active: Story = {};

export const Inactive: Story = {
  args: {
    inert: false,
  },
};
