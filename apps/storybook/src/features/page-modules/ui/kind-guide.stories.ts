import type { Meta, StoryObj } from "@storybook/react-vite";

import { KindGuide } from "@/features/page-modules/ui/kind-guide";

const meta = {
  title: "features/page-modules/KindGuide",
  component: KindGuide,
  parameters: { stage: "fill", contentLang: null },
} satisfies Meta<typeof KindGuide>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
