import type { Meta, StoryObj } from "@storybook/react-vite";

import { ColumnInfoList } from "@/features/images/ui/info/column-info-list";

const meta = {
  title: "features/images/ColumnInfoList",
  component: ColumnInfoList,
  args: {
    items: [
      { label: "撮影日時", value: "2025/05/01 18:42(UTC+09:00)" },
      { label: "レンズ", value: "XF16-55mmF2.8 R LM WR" },
      { label: "シャッター速度", value: "1/250秒" },
    ],
  },
  parameters: { stage: "fill" },
} satisfies Meta<typeof ColumnInfoList>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
