import type { Meta, StoryObj } from "@storybook/react-vite";

import { TagPicker } from "@/components/tags/tag-picker";
import { TagPopoverBody } from "@/components/tags/ui/tag-popover-body";

const meta = {
  title: "components/tags/TagPopoverBody",
  component: TagPopoverBody,
  parameters: { stage: "fill" },
  args: {
    label: "画像に付けるタグ",
    children: (
      <TagPicker
        tags={[
          { id: "sea", name: "海" },
          { id: "mountain", name: "山" },
        ]}
        selected={[]}
        isDisabled={false}
        searchRef={{ current: null }}
        onChange={() => undefined}
        onCreate={() => undefined}
      />
    ),
  },
} satisfies Meta<typeof TagPopoverBody>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Suggestions: Story = {};
