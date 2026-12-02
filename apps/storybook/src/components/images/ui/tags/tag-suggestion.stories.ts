import type { Meta, StoryObj } from "@storybook/react-vite";

import { TagSuggestion } from "@/components/images/ui/tags/tag-suggestion";

const meta = {
  title: "components/images/TagSuggestion",
  component: TagSuggestion,
  args: { id: "sea", name: "海", detail: "12枚", onPick: () => undefined },
} satisfies Meta<typeof TagSuggestion>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Selected: StoryObj<typeof meta> = { args: { selected: true } };
