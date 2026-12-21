import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { KindRefreshNotice } from "@/features/page-modules/kinds/kind-refresh-notice";

const ready = { retry: fn<() => void>(), isRetrying: false };

const retrying = { ...ready, isRetrying: true };

const meta = {
  title: "features/page-modules/KindRefreshNotice",
  component: KindRefreshNotice,
  args: { refreshFailure: ready },
  parameters: { contentLang: null },
} satisfies Meta<typeof KindRefreshNotice>;

export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};

export const Retrying: Story = { args: { refreshFailure: retrying } };
