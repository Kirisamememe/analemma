import type { Meta, StoryObj } from "@storybook/react-vite";

import { TagPicker } from "@/features/images/tags/tag-picker";
import { ImageTagPopoverBody } from "@/features/images/ui/tags/image-tag-popover-body";

const meta = {
  title: "features/images/ImageTagPopoverBody",
  component: ImageTagPopoverBody,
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
        onChange={() => undefined}
        onCreate={() => undefined}
      />
    ),
  },
} satisfies Meta<typeof ImageTagPopoverBody>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Suggestions: Story = {};
