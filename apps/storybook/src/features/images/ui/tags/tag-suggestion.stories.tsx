import type { Meta, StoryObj } from "@storybook/react-vite";

import { TagPrints } from "@/features/images/ui/tags/tag-prints";
import { TagSuggestion } from "@/features/images/ui/tags/tag-suggestion";
import { sampleImage } from "@/testing/sample-images";

const meta = {
  title: "features/images/TagSuggestion",
  component: TagSuggestion,
  args: { id: "sea", name: "海", detail: "12枚", onPick: () => undefined },
} satisfies Meta<typeof TagSuggestion>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Selected: StoryObj<typeof meta> = { args: { selected: true } };

export const Thumbnails: StoryObj<typeof meta> = {
  /** 使用中の画像を2枚表示する見本。 */
  render: () => (
    <TagPrints
      sources={[
        sampleImage("morning-lake")[0].url,
        sampleImage("dusk-ridge")[0].url,
      ]}
    />
  ),
};
