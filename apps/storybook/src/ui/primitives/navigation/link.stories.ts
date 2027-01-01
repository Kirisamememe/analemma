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

export const Block: Story = {
  args: { href: "/", variant: "block", children: "リンクで包んだ画像と文字" },
};

export const Stretched: Story = {
  args: {
    href: "/",
    variant: "stretched",
    children: "枠の全体が押せるリンク",
  },
};

export const None: Story = {
  args: { variant: "none" },
};
