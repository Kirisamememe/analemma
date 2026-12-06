import type { Meta, StoryObj } from "@storybook/react-vite";

import { MediaLabel } from "@/components/images/ui/media-label";

const meta = {
  title: "components/images/MediaLabel",
  component: MediaLabel,
  args: { children: "非公開" },
} satisfies Meta<typeof MediaLabel>;

export default meta;

export const Default: StoryObj<typeof meta> = {};

export const LongText: StoryObj<typeof meta> = {
  args: { children: "夕暮れの港と漁船のあかり、冬の終わりの海辺" },
};
