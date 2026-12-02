import type { Meta, StoryObj } from "@storybook/react-vite";

import { AppLogo } from "@analemma/ui/primitives/graphics/app-logo";

const meta = {
  title: "primitives/AppLogo",
  component: AppLogo,
} satisfies Meta<typeof AppLogo>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
