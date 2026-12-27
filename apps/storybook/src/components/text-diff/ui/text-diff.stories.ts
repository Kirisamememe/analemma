import type { Meta, StoryObj } from "@storybook/react-vite";

import { TextDiff } from "@/components/text-diff/ui/text-diff";

const meta = {
  title: "components/text-diff/TextDiff",
  component: TextDiff,
  args: {
    before: "更新はゆっくりです。",
    after: "更新は毎週金曜日です。",
    emptyLabel: "未入力",
  },
  parameters: { stage: "fill" },
} satisfies Meta<typeof TextDiff>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OneLine: Story = {};

export const LongText: Story = {
  args: {
    before: [
      "はじめまして。",
      "写真と文章を置いています。",
      "",
      "カメラは10年使っています。",
      "旅先で撮ったものが多いです。",
      "",
      "連絡はメールでお願いします。",
      "返事は1週間ほどかかります。",
    ].join("\n"),
    after: [
      "はじめまして。",
      "写真と文章と、ときどき動画を置いています。",
      "",
      "カメラは10年使っています。",
      "旅先で撮ったものが多いです。",
      "",
      "連絡はメールでお願いします。",
      "返事は3日ほどかかります。",
      "",
      "SNS は見ていません。",
    ].join("\n"),
  },
};

export const Filled: Story = { args: { before: "", after: "写真を撮る人" } };
export const Emptied: Story = { args: { before: "写真を撮る人", after: "" } };

export const Rewritten: Story = {
  args: { before: "写真を撮る人", after: "https://example.com/about" },
};
