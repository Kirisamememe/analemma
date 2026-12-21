import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { RefreshNotice } from "@/components/states/ui/refresh-notice";

const meta = {
  title: "components/states/RefreshNotice",
  component: RefreshNotice,
  args: {
    isRetrying: false,
    onRetry: fn<() => void>(),
    onRestoreFocus: fn<() => void>(),
  },
  parameters: { contentLang: null },
} satisfies Meta<typeof RefreshNotice>;

export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};

export const Retrying: Story = { args: { isRetrying: true } };
