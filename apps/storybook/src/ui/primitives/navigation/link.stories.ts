import type { Meta, StoryObj } from "@storybook/react-vite";

import { Link } from "@analemma/ui/primitives/navigation/link";

const meta = {
  title: "primitives/Link",
  component: Link,
  args: { href: "/security", children: "パスキーとセッション" },
} satisfies Meta<typeof Link>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Back: Story = {
  args: {
    href: "/page-modules",
    variant: "back",
    children: "ページモジュールの一覧",
  },
};

export const Forward: Story = { args: { variant: "forward" } };

export const Block: Story = {
  args: { href: "/", variant: "block", children: "画像と文字を包む中身" },
};

export const Stretched: Story = {
  args: {
    href: "/",
    variant: "stretched",
    children: "展示の枠の全体を押せる題",
  },
};
