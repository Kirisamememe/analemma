import type { Meta, StoryObj } from "@storybook/react-vite";

import { StackedInfoList } from "@/features/images/ui/info/stacked-info-list";

const meta = {
  title: "features/images/StackedInfoList",
  component: StackedInfoList,
  args: {
    items: [
      {
        label: "説明",
        value:
          "五月の連休、峠から西の稜線を見た。\n陽が落ちる直前の十分ほど、山の重なりが一枚ずつ色を変えていった。",
      },
      { label: "alt", value: "夕日の残る空の下に、山並みが二重に重なる" },
    ],
  },
  parameters: { stage: "fill" },
} satisfies Meta<typeof StackedInfoList>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
