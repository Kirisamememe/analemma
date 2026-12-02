import type { Meta, StoryObj } from "@storybook/react-vite";

import { TagPopover } from "@analemma/ui/primitives/collections/tag-popover";
import { TextField } from "@analemma/ui/primitives/form-fields";

const meta = {
  title: "primitives/TagPopover",
  component: TagPopover,
  args: {
    trigger: "overflow",
    label: "その他のタグ",
    title: "タグで絞り込み",
    children: <TextField label="タグ名" name="tag" />,
  },
} satisfies Meta<typeof TagPopover>;

export default meta;

export const Filter: StoryObj<typeof meta> = {};

export const Assign: StoryObj<typeof meta> = {
  args: { trigger: "add", label: "タグを付ける", title: "画像に付けるタグ" },
};
