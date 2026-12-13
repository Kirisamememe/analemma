import type { Meta, StoryObj } from "@storybook/react-vite";

import { AppLogo } from "@/components/shell/ui/app-logo";

const meta = {
  title: "components/shell/AppLogo",
  component: AppLogo,
} satisfies Meta<typeof AppLogo>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
