import type { Meta, StoryObj } from "@storybook/react-vite";

import { Text } from "@analemma/ui/typography";

import { PageContainer } from "@/components/shell/ui/page-container";

const meta = {
  title: "components/shell/PageContainer",
  component: PageContainer,
  args: {
    width: "page",
    children: (
      <Text>画面の種別に応じた最大幅で中身を絞り、左右の中央に寄せます。</Text>
    ),
  },
  parameters: { layout: "fullscreen", stage: null },
} satisfies Meta<typeof PageContainer>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Narrow: Story = {
  args: { width: "narrow" },
};

export const Form: Story = {
  args: { width: "form" },
};

export const Page: Story = {
  args: { width: "page" },
};
